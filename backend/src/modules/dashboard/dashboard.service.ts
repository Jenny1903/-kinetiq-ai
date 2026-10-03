import { MealLog,PrismaClient } from '@prisma/client';
import { db } from '../../config/db';

/**
 * Computes all dashboard metrics and statistics
 * Queries: User, WorkoutSession, MealLog, UserTarget, UserProfile
 */
Days are grouped in UTC. A user far from UTC may see a late-night meal land
 * on the neighbouring day; handle that later by sending the user's timezone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const COMPLIANCE_TOLERANCE = 0.1; // within 10% of the calorie target

const DEFAULT_CALORIES = 2500;
const DEFAULT_PROTEIN_G = 150;
const DEFAULT_CARBS_G = 250;
const DEFAULT_FAT_G = 70;

function dayKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

function utcMidnight(date: Date): Date {
  return new Date(`${dayKey(date)}T00:00:00.000Z`);
}

//Total calories per day, keyed by YYYY-MM-DD
function caloriesByDay(logs: MealLog[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const log of logs) {
    const key = dayKey(log.mealDate);
    map.set(key, (map.get(key) ?? 0) + log.caloriesLogged);
  }
  return map;
}

function isCompliant(dayCalories: number, targetCalories: number): boolean {
  const tolerance = targetCalories * COMPLIANCE_TOLERANCE;
  return dayCalories >= targetCalories - tolerance && dayCalories <= targetCalories + tolerance;
}

// % of logged days that landed within tolerance of the calorie target.
function complianceRate(logs: MealLog[], targetCalories: number): number {
  const days = caloriesByDay(logs);
  if (days.size === 0) return 0;
  let compliantDays = 0;
  days.forEach((cals) => {
    if (isCompliant(cals, targetCalories)) compliantDays++;
  });
  return Math.round((compliantDays / days.size) * 100);
}

///Consecutive active days ending today (or yesterday, if nothing logged yet today).
function currentStreak(dates: Date[], now: Date): number {
  const activeDays = new Set(dates.map(dayKey));
  let cursor = utcMidnight(now);
  if (!activeDays.has(dayKey(cursor))) {
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  let streak = 0;
  while (activeDays.has(dayKey(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
}

export class DashboardService {
  private prisma: PrismaClient = prisma;

  /**
   * Get weekly dashboard summary
   * Returns: compliance, calories, macros, workout stats, meal stats, achievements
   */
  async getWeeklySummary(userId: string) {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
      const todayStart = utcMidnight(now);

      const [user, mealLogs, completedSessions, rpeAgg, achievements] = await Promise.all([
        this.prisma.user.findUniqueOrThrow({
          where: { id: userId },
          select: { target: true, profile: true, dietaryPreference: true },
        }),
        this.prisma.mealLog.findMany({
          where: { userId, mealDate: { gte: weekAgo, lte: now } },
        }),
        this.prisma.workoutSession.findMany({
          where: {
            userId,
            completedAt: { not: null },
            workoutDate: { gte: weekAgo, lte: now },
          },
          select: { durationMinutes: true },
        }),
        this.prisma.sessionExerciseLog.aggregate({
          _avg: { rpe: true },
          where: {
            rpe: { not: null },
            session: {
              userId,
              completedAt: { not: null },
              workoutDate: { gte: weekAgo, lte: now },
            },
          },
        }),
        this.getAchievements(userId),
      ]);

      const dailyCalories = user.target?.targetCalories ?? DEFAULT_CALORIES;

      const todayLogs = mealLogs.filter((log) => log.mealDate >= todayStart);
      const sum = (logs: MealLog[], pick: (l: MealLog) => number) =>
        logs.reduce((total, log) => total + pick(log), 0);

      const compliance = complianceRate(mealLogs, dailyCalories);

      return {
        weeklyCompliance: compliance,
        caloriesBurned: sum(mealLogs, (l) => l.caloriesLogged),
        caloriesTarget: dailyCalories * 7,
        macros: {
          proteinCurrent: Math.round(sum(todayLogs, (l) => l.proteinLogged)),
          proteinTarget: user.target?.targetProteinG ?? DEFAULT_PROTEIN_G,
          carbsCurrent: Math.round(sum(todayLogs, (l) => l.carbsLogged)),
          carbsTarget: user.target?.targetCarbsG ?? DEFAULT_CARBS_G,
          fatCurrent: Math.round(sum(todayLogs, (l) => l.fatLogged)),
          fatTarget: user.target?.targetFatG ?? DEFAULT_FAT_G,
        },
        workoutStats: {
          completed: completedSessions.length,
          target: user.profile?.daysPerWeek ?? 4,
          totalMinutes: completedSessions.reduce((total, s) => total + (s.durationMinutes ?? 0), 0),
          averageRPE: Math.round((rpeAgg._avg.rpe ?? 0) * 10) / 10,
        },
        mealStats: {
          logged: mealLogs.length,
          // mealsPerDay lives on DietaryPreference, not UserProfile
          target: (user.dietaryPreference?.mealsPerDay ?? 3) * 7,
          complianceRate: compliance,
        },
        achievements,
      };
    }

    //Daily breakdown for the past week
    async getWeeklyCompliance(userId: string) {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * DAY_MS);

      const [mealLogs, target] = await Promise.all([
        this.prisma.mealLog.findMany({
          where: { userId, mealDate: { gte: weekAgo, lte: now } },
          orderBy: { mealDate: 'asc' },
        }),
        this.prisma.userTarget.findUnique({ where: { userId } }),
      ]);

      const targetCalories = target?.targetCalories ?? DEFAULT_CALORIES;

      const byDay = new Map<string, { calories: number; mealCount: number }>();
      for (const log of mealLogs) {
        const key = dayKey(log.mealDate);
        const entry = byDay.get(key) ?? { calories: 0, mealCount: 0 };
        entry.calories += log.caloriesLogged;
        entry.mealCount += 1;
        byDay.set(key, entry);
      }

      return Array.from(byDay.entries()).map(([date, data]) => ({
        date,
        calories: data.calories,
        target: targetCalories,
        compliant: isCompliant(data.calories, targetCalories),
        mealCount: data.mealCount,
      }));
    }

    ///Daily TOTALS for the last N days (1-90)
    async getProgressTrend(userId: string, days: number = 7) {
      const safeDays = Math.min(Math.max(Math.trunc(days) || 7, 1), 90);
      const now = new Date();
      const startDate = new Date(now.getTime() - safeDays * DAY_MS);

      const mealLogs = await this.prisma.mealLog.findMany({
        where: { userId, mealDate: { gte: startDate, lte: now } },
        orderBy: { mealDate: 'asc' },
      });

      const byDay = new Map<string, { calories: number; protein: number; count: number }>();
      for (const log of mealLogs) {
        const key = dayKey(log.mealDate);
        const entry = byDay.get(key) ?? { calories: 0, protein: 0, count: 0 };
        entry.calories += log.caloriesLogged;
        entry.protein += log.proteinLogged;
        entry.count += 1;
        byDay.set(key, entry);
      }

      return Array.from(byDay.entries()).map(([date, data]) => ({
        date,
        caloriesPerDay: Math.round(data.calories),
        proteinPerDay: Math.round(data.protein),
        mealCount: data.count,
      }));
    }

    ///Achievement badges. Icon names match the Flutter IconType enum
    async getAchievements(userId: string) {
      const now = new Date();
      const since = new Date(now.getTime() - 45 * DAY_MS);

      const [user, mealCount, recentMeals, recentWorkouts, progressedExercises] = await Promise.all([
        this.prisma.user.findUniqueOrThrow({
          where: { id: userId },
          select: { createdAt: true },
        }),
        this.prisma.mealLog.count({ where: { userId } }),
        this.prisma.mealLog.findMany({
          where: { userId, mealDate: { gte: since } },
          select: { mealDate: true },
        }),
        this.prisma.workoutSession.findMany({
          where: { userId, workoutDate: { gte: since } },
          select: { workoutDate: true },
        }),
        this.prisma.workoutProgression.findMany({
          where: { userId },
          distinct: ['exerciseId'],
          select: { exerciseId: true },
        }),
      ]);

      const streak = currentStreak(
        [...recentMeals.map((m) => m.mealDate), ...recentWorkouts.map((w) => w.workoutDate)],
        now,
      );
      const hasActivity = mealCount > 0 || recentWorkouts.length > 0;
      const accountAgeDays = (now.getTime() - user.createdAt.getTime()) / DAY_MS;
      const progressions = progressedExercises.length;

      return [
        {
          id: 'week_1',
          label: 'Week 1',
          description: 'Stay active through your first week',
          icon: 'week',
          unlocked: hasActivity && accountAgeDays >= 7,
        },
        {
          id: 'streak_30',
          label: '30-Day Streak',
          description: `${Math.min(streak, 30)}/30 days in a row`,
          icon: 'streak',
          unlocked: streak >= 30,
        },
        {
          id: 'meals_50',
          label: '50 Meals',
          description: `${Math.min(mealCount, 50)}/50 meals logged`,
          icon: 'meals',
          unlocked: mealCount >= 50,
        },
        {
          id: 'progressions_10',
          label: '10 Progressions',
          description: `${Math.min(progressions, 10)}/10 exercises`,
          icon: 'progressions',
          unlocked: progressions >= 10,
        },
      ];
    }
  }
