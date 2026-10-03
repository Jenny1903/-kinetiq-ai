import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';
import { evaluateAllProgressions } from './progression.service';

export async function createSessionHandler(req: Request, res: Response): Promise<void> {
  const userId = req.userId;
  if (!userId) throw new ApiError(401, 'UNAUTHORIZED', 'Must be logged in.');

  const { workoutDate, splitFocus } = req.body;
  if (!workoutDate || !splitFocus) {
    throw new ApiError(400, 'MISSING_FIELDS', 'workoutDate and splitFocus required.');
  }

  const session = await prisma.workoutSession.create({
    data: { userId, workoutDate: new Date(workoutDate), splitFocus },
  });

  res.status(201).json({ sessionId: session.id, status: 'started' });
}

export async function logExerciseHandler(req: Request, res: Response): Promise<void> {
  const userId = req.userId;
  if (!userId) throw new ApiError(401, 'UNAUTHORIZED', 'Must be logged in.');

  const { sessionId, exerciseId, completedSets, actualReps, weight, rpe } = req.body;
  if (!sessionId || !exerciseId) {
    throw new ApiError(400, 'MISSING_FIELDS', 'sessionId and exerciseId required.');
  }

  // Verify session belongs to user
  const session = await prisma.workoutSession.findUnique({
    where: { id: sessionId },
  });
  if (!session || session.userId !== userId) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Workout session not found.');
  }

  // Log the exercise
  const log = await prisma.sessionExerciseLog.create({
    data: {
      sessionId,
      exerciseId,
      plannedSets: req.body.plannedSets || 3,
      plannedReps: req.body.plannedReps || '8-12',
      completedSets,
      actualReps,
      weight: weight ? parseFloat(weight) : null,
      rpe: rpe ? Math.min(10, Math.max(1, rpe)) : null,
    },
  });

  res.status(201).json({ logId: log.id, recorded: true });
}

export async function completeSessionHandler(req: Request, res: Response): Promise<void> {
  const userId = req.userId;
  if (!userId) throw new ApiError(401, 'UNAUTHORIZED', 'Must be logged in.');

  const { sessionId, durationMinutes } = req.body;
  if (!sessionId) {
    throw new ApiError(400, 'MISSING_FIELDS', 'sessionId required.');
  }

  const session = await prisma.workoutSession.findUnique({
    where: { id: sessionId },
    include: { exercises: true },
  });

  if (!session || session.userId !== userId) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Workout session not found.');
  }

  // Mark complete
  const updated = await prisma.workoutSession.update({
    where: { id: sessionId },
    data: {
      completedAt: new Date(),
      durationMinutes: durationMinutes || undefined,
    },
  });

  // Evaluate progression for all exercises in this session
  const progressionRecs = await evaluateAllProgressions(prisma, userId);

  res.status(200).json({
    sessionId: updated.id,
    status: 'completed',
    exercisesLogged: session.exercises.length,
    progressionRecommendations: progressionRecs,
  });
}

export async function getWorkoutHistoryHandler(req: Request, res: Response): Promise<void> {
  const userId = req.userId;
  if (!userId) throw new ApiError(401, 'UNAUTHORIZED', 'Must be logged in.');

  const days = parseInt(req.query.days as string) || 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId,
      workoutDate: { gte: since },
    },
    include: { exercises: { include: { exercise: true } } },
    orderBy: { workoutDate: 'desc' },
  });

  const completedCount = sessions.filter((s) => s.completedAt).length;
  const compliancePercent = sessions.length > 0 ? (completedCount / sessions.length) * 100 : 0;

  res.status(200).json({
    totalSessions: sessions.length,
    completedSessions: completedCount,
    compliancePercent: compliancePercent.toFixed(1),
    sessions: sessions.map((s) => ({
      id: s.id,
      date: s.workoutDate,
      focus: s.splitFocus,
      exerciseCount: s.exercises.length,
      completed: !!s.completedAt,
      duration: s.durationMinutes,
    })),
  });
}
