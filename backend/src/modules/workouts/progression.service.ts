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

//parse actual Reps string
function parseReps(actualReps: string): number[]{
    return actualReps.split(',').map((r) => parseInt(r.trim(), 10));
    }

function parseTargetReps(targetReps: string): { min: number; max: number } {
     const [min, max] = targetReps.split('-').map((r) => parseInt(r.trim(), 10));
     return { min, max };
    }

//did the user hit target reps for a set?
function didCompleteSet(actualReps: number, targetMin: number, targetMax: number): boolean{
    return actualReps >= targetMin;
    }

//did they hit the upper range? signal of good progression
function hitUpperRange(actualReps: number, targetReps: number): boolean {
    return actualReps => targetMax;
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
                exercise: { id: exerciseId },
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
            actualReps: log.actualReps || '',
            weight: log.weight ? parseFloat(log.weight.toString()) : 0,
            rep: log.rep || undefined,
            completed: (log.completedSets || 0) >= log.plannedSets,
            }));
        }

    //main logic: evaluate performance and recommend progression
    export async function evaluateProgression(
        prisma: PrismaClient,
        userId: string,
        exerciseId: string,
        exerciseName: string,
        ): Promise<ProgressionRecommendation> {
            const performance = await fetchExercisePerformance(prisma, userId, exerciseId);

            if(performance.length < 2){
                return{
                    exerciseId,
                    exerciseName,
                    action: 'none',
                    reasoning: 'Not enough historical data (need at least 2 sessions)',
                    confidence: 0,
                    };
                }

            //analyze last 2 sessions
            const recentPerformance = performance.slice(0, 2);
            const {min: targetMin, ma: targetMax} = parseTargetReps(recentPerformance[0].plannedReps);

            let completionCount = 0;
            let upperRangeCount = 0;
            let averageRpe = 0;
            let rpeCount = 0;

            for(const perf of recentPerformance) {
                const reps = parseReps(perf.actualReps);
                const lastSetReps= reps[reps.length -1] || 0;

                if(didCompleteSet(lastSetReps, targetMin, targetMax)) {
                    completionCount++;
                    }
                if(hitUpperRange(lastSetReps, targetMax)) {
                    upperRangeCount++;
                    }
                if(perf.rpe){
                    averageRpe += perf.rpe;
                    rpeCount++;
                    }
                }

            const completionRate = completionCount / recentPerformance.length;
            averageRpe = rpeCount > 0 ? averageRpe / rpeCount : 0;

            const currentWeight = recentPerformance[0].weight;

            //decision logic
            if(averageRpe > 8 && completionRate > 0.75){
                //Overtraining: deload work
                return {
                    exerciseId,
                    exerciseName,
                    action: 'deload',
                    newWeight: currentWeight* 0.85,
                    reasoning: `High RPE (${averageRpe.toFixed(1)}) despite high completion (${(completionRate * 100).toFixed(0)}%). Consider deload week.`,
                    confidence: 0.8,
                    };
                }

            if(completionRate >= 0.9 && upperRangeCount >= 1){
                //strong progression signal: increase weight
                const increase = currentWeight < 20 ? 2.5 : 5; //smaller jumps for light weight
                return {
                    exerciseId,
                    exerciseName,
                    action: 'progress',
                    newWeight: currentWeight + increase,
                    reasoning: `completed target reps on ${(completionRate * 100).toFixed(0)}% of sessions. Ready to increase weight.`,
                    confidence: 0.85,
                    };
                }

            if(completionRate < 0.5){
                //struggling: deload
                return{
                    exerciseId,
                    exerciseName,
                    action: 'deload',
                    newWeight: currentWeight * 0.9,
                    reasoning: `Only ${(completionRate * 100).toFixed(0)}% completion rate. Deload week recommended.`,
                    confidence: 0.7,
                    };
                }

            //no clear signal: maintain
            return{
                exerciseId,
                exerciseName,
                action: 'maintain',
                reasoning: `Steady progress. Maintain current weight and intensity.`,
                confidence: 0.5,
                };
            }

        //evaluate all exercise in a user's recent workouts
        export async function evaluateAllProgressions(
            prisma: PrismaClient,
            userId: string,
            ): Promise<ProgressionRecommendation[]> {
                //get all unique exercise from last 30 days of workouts
                const recentSessions = await prisma.workoutSession.findMany({
                  where: {
                    userId,
                    workoutDate: {
                      gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                      },
                     },
                  include: {
                    exercises: {
                      include: { exercise: true},
                  },
                },
            });

        const uniqueExercise = new Map<string, string>();
        for (const session of recentSessions) {
            for (const log of session.exercises) {
                uniqueExercise.set(log.exerciseId, log.exercise.name);
                }
            }

        //Evaluate each
        const recommendations: ProgressionRecommendation[] = [];
        for(const [exerciseId, exerciseName] of uniqueExercise) {
            const rec = await evaluateProgression(prisma, userId, exerciseId, exerciseName);
            if(rec.action !== 'none') {
                recommendations.push(rec);
                }
            }
        return recommendations;

}
