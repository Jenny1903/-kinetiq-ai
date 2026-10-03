import { PrismaClient } from '@prisma/client';

export interface ProgressionRecommendation {
  exerciseId: string;
  exerciseName: string;
  action: 'progress' | 'maintain' | 'deload' | 'none';
  newWeight?: number;
  reasoning: string;
  confidence: number; // 0.0-1.0
}

export interface ExercisePerformance {
  sessionDate: Date;
  plannedReps: string;
  actualReps: string;
  weight: number;
  rpe?: number;
  completed: boolean;
}

//(invalid entries are dropped)
function parseReps(actualReps: string): number[] {
  return actualReps
    .split(',')
    .map((r) => parseInt(r.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

///{min: 8, max: 12}
function parseTargetReps(targetReps: string): { min: number; max: number } {
  const [minRaw, maxRaw] = targetReps.split('-').map((r) => parseInt(r.trim(), 10));
  const min = Number.isNaN(minRaw) ? 8 : minRaw;
  const max = maxRaw === undefined || Number.isNaN(maxRaw) ? min : maxRaw;
  return { min, max };
}

//Did the user reach at least the bottom of the rep range?
function hitMinimum(actualReps: number, targetMin: number): boolean {
  return actualReps >= targetMin;
}


//Did they reach the top of the range? Signal of good progression.
function hitUpperRange(actualReps: number, targetMax: number): boolean {
  return actualReps >= targetMax;
}

// Gym plates come in 2.5 kg steps
function roundToPlate(weight: number): number {
  return Math.round(weight / 2.5) * 2.5;
}

async function fetchExercisePerformance(
  prisma: PrismaClient,
  userId: string,
  exerciseId: string,
  days: number = 14,
): Promise<ExercisePerformance[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const logs = await prisma.sessionExerciseLog.findMany({
    where: {
      exerciseId,
      session: {
        userId,
        workoutDate: { gte: since },
      },
    },
    include: { session: true },
    orderBy: { session: { workoutDate: 'desc' } },
  });

  return logs.map((log) => ({
    sessionDate: log.session.workoutDate,
    plannedReps: log.plannedReps,
    actualReps: log.actualReps ?? '',
    weight: log.weight ? parseFloat(log.weight.toString()) : 0,
    // BUG FIX: was `rep: log.rep` (field does not exist)
    rpe: log.rpe ?? undefined,
    completed: (log.completedSets ?? 0) >= log.plannedSets,
  }));
}

//Main logic: evaluate performance and recommend progression
export async function evaluateProgression(
  prisma: PrismaClient,
  userId: string,
  exerciseId: string,
  exerciseName: string,
): Promise<ProgressionRecommendation> {
  const performance = await fetchExercisePerformance(prisma, userId, exerciseId);

  if (performance.length < 2) {
    return {
      exerciseId,
      exerciseName,
      action: 'none',
      reasoning: 'Not enough historical data (need at least 2 sessions)',
      confidence: 0,
    };
  }

  // Analyze last 2 sessions
  const recentPerformance = performance.slice(0, 2);
  const { min: targetMin, max: targetMax } = parseTargetReps(recentPerformance[0].plannedReps);

  let completionCount = 0;
  let upperRangeCount = 0;
  let rpeTotal = 0;
  let rpeCount = 0;

  for (const perf of recentPerformance) {
    const reps = parseReps(perf.actualReps);
    const lastSetReps = reps[reps.length - 1] || 0;

    // Completed = did all planned sets AND reached the minimum reps on the last set
    if (perf.completed && hitMinimum(lastSetReps, targetMin)) {
      completionCount++;
    }
    if (hitUpperRange(lastSetReps, targetMax)) {
      upperRangeCount++;
    }
    if (perf.rpe) {
      rpeTotal += perf.rpe;
      rpeCount++;
    }
  }

  const completionRate = completionCount / recentPerformance.length;
  const averageRpe = rpeCount > 0 ? rpeTotal / rpeCount : 0;
  const currentWeight = recentPerformance[0].weight;

  // Bodyweight exercises (no load logged): suggest reps, not kilos
  if (currentWeight <= 0) {
    return {
      exerciseId,
      exerciseName,
      action: 'maintain',
      reasoning: 'No external weight logged. Add reps or a tougher variation instead.',
      confidence: 0.4,
    };
  }

  // High effort despite hitting targets: back off
  if (averageRpe > 8 && completionRate > 0.75) {
    return {
      exerciseId,
      exerciseName,
      action: 'deload',
      newWeight: roundToPlate(currentWeight * 0.85),
      reasoning: `High RPE (${averageRpe.toFixed(1)}) despite high completion (${(completionRate * 100).toFixed(0)}%). Consider a deload week.`,
      confidence: 0.8,
    };
  }

  // Strong progression signal: increase weight
  if (completionRate >= 0.9 && upperRangeCount >= 1) {
    const increase = currentWeight < 20 ? 2.5 : 5; // smaller jumps for light weights
    return {
      exerciseId,
      exerciseName,
      action: 'progress',
      newWeight: currentWeight + increase,
      reasoning: `Completed target reps in ${(completionRate * 100).toFixed(0)}% of recent sessions. Ready to increase weight.`,
      confidence: 0.85,
    };
  }

  // Struggling: deload
  if (completionRate < 0.5) {
    return {
      exerciseId,
      exerciseName,
      action: 'deload',
      newWeight: roundToPlate(currentWeight * 0.9),
      reasoning: `Only ${(completionRate * 100).toFixed(0)}% completion rate. Deload week recommended.`,
      confidence: 0.7,
    };
  }

  // No clear signal: maintain
  return {
    exerciseId,
    exerciseName,
    action: 'maintain',
    reasoning: 'Steady progress. Maintain current weight and intensity.',
    confidence: 0.5,
  };
}

// Evaluate all exercises in a user's recent workouts
export async function evaluateAllProgressions(
  prisma: PrismaClient,
  userId: string,
): Promise<ProgressionRecommendation[]> {
  // Get all unique exercises from the last 30 days of workouts
  const recentSessions = await prisma.workoutSession.findMany({
    where: {
      userId,
      workoutDate: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    include: {
      exercises: {
        include: { exercise: true },
      },
    },
  });

  const uniqueExercises = new Map<string, string>();
  for (const session of recentSessions) {
    for (const log of session.exercises) {
      uniqueExercises.set(log.exerciseId, log.exercise.name);
    }
  }

  const recommendations: ProgressionRecommendation[] = [];
  for (const [exerciseId, exerciseName] of uniqueExercises) {
    const rec = await evaluateProgression(prisma, userId, exerciseId, exerciseName);
    if (rec.action !== 'none') {
      recommendations.push(rec);
    }
  }
  return recommendations;
}