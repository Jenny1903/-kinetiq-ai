import { PrismaClient } from '@prisma/client';
import { db } from '../../config/db';

/**
 * Computes all dashboard metrics and statistics
 * Queries: User, WorkoutSession, MealLog, UserTarget, UserProfile
 */

export class DashboardService {
  private prisma: PrismaClient = db;

  /**
   * Get weekly dashboard summary
   * Returns: compliance, calories, macros, workout stats, meal stats, achievements
   */
  async getWeeklySummary(userId: string) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        profile: true,
        target: true,
        workoutSessions: {
          where: {
            workoutDate: { gte: weekAgo },
          },
        },
        mealLogs: {
          where: {
            mealDate: { gte: weekAgo },
          },
        },
      },
    });

    // Calculate weekly compliance (% of days hitting macro targets)
    const weeklyCompliance = await this.calculateCompliance(userId, weekAgo, now);

    // Get calorie summaries
    const mealSummary = await this.getMealSummary(userId, weekAgo, now);
    const macroSummary = await this.getMacroSummary(userId, weekAgo, now);

    // Workout stats
    const workoutStats = {
      completed: user.workoutSessions.length,
      target: user.profile?.daysPerWeek || 4,
      totalMinutes: user.workoutSessions.reduce(
        (sum, s) => sum + (s.durationMinutes || 0),
        0
      ),
      averageRPE: this.calculateAverageRPE(user.workoutSessions),
    };

    // Meal stats
    const mealStats = {
      logged: user.mealLogs.length,
      target: user.profile?.mealsPerDay || 3 * 7, // 3 meals per day * 7 days
      complianceRate: weeklyCompliance,
    };

    // Get achievements
    const achievements = await this.getAchievements(userId);

    return {
      weeklyCompliance,
      caloriesBurned: mealSummary.totalCalories,
      caloriesTarget: user.target?.targetCalories || 2500,
      macros: macroSummary,
      workoutStats,
      mealStats,
      achievements,
    };
  }

  /**
   * Calculate weekly compliance rate
   * Compliance = % of days where user hit macro targets (within 10% tolerance)
   */
  private async calculateCompliance(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const mealLogs = await this.prisma.mealLog.findMany({
      where: {
        userId,
        mealDate: { gte: startDate, lte: endDate },
      },
    });

    if (mealLogs.length === 0) return 0;

    // Group by day
    const dayMap = new Map<string, typeof mealLogs>();
    mealLogs.forEach((log) => {
      const day = log.mealDate.toISOString().split('T')[0];
      if (!dayMap.has(day)) dayMap.set(day, []);
      dayMap.get(day)!.push(log);
    });

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { target: true },
    });

    if (!user.target) return 0;

    // Check compliance per day (within 10% of target)
    let compliantDays = 0;
    dayMap.forEach((logs) => {
      const dayCalories = logs.reduce((sum, log) => sum + log.calories, 0);
      const tolerance = user.target!.targetCalories * 0.1; // 10% tolerance

      if (
        dayCalories >= user.target!.targetCalories - tolerance &&
        dayCalories <= user.target!.targetCalories + tolerance
      ) {
        compliantDays++;
      }
    });

    return (compliantDays / dayMap.size) * 100;
  }

  /**
   * Get weekly meal summary
   */
  private async getMealSummary(
    userId: string,
    startDate: Date,
    endDate: Date
  ) {
    const mealLogs = await this.prisma.mealLog.findMany({
      where: {
        userId,
        mealDate: { gte: startDate, lte: endDate },
      },
    });

    const totalCalories = mealLogs.reduce((sum, log) => sum + log.calories, 0);

    return { totalCalories, mealCount: mealLogs.length };
  }

  /**
   * Get weekly macro summary
   */
  private async getMacroSummary(
    userId: string,
    startDate: Date,
    endDate: Date
  ) {
    const mealLogs = await this.prisma.mealLog.findMany({
      where: {
        userId,
        mealDate: { gte: startDate, lte: endDate },
      },
    });

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { target: true },
    });

    const totals = {
      protein: mealLogs.reduce((sum, log) => sum + log.proteinG, 0),
      carbs: mealLogs.reduce((sum, log) => sum + log.carbsG, 0),
      fat: mealLogs.reduce((sum, log) => sum + log.fatG, 0),
    };

    return {
      proteinCurrent: Math.round(totals.protein),
      proteinTarget: user.target?.targetProteinG || 150,
      carbsCurrent: Math.round(totals.carbs),
      carbsTarget: user.target?.targetCarbsG || 250,
      fatCurrent: Math.round(totals.fat),
      fatTarget: user.target?.targetFatG || 70,
    };
  }

  /**
   * Calculate average RPE from workout sessions
   */
  private calculateAverageRPE(sessions: any[]): number {
    if (sessions.length === 0) return 0;

    // TODO: Get RPE from session exercise logs
    // This is placeholder - actual RPE comes from SessionExerciseLog
    return 6.5;
  }

  /**
   * Get weekly compliance details (daily breakdown)
   */
  async getWeeklyCompliance(userId: string) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const mealLogs = await this.prisma.mealLog.findMany({
      where: {
        userId,
        mealDate: { gte: weekAgo, lte: now },
      },
      orderBy: { mealDate: 'asc' },
    });

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { target: true },
    });

    // Group by day
    const dayMap = new Map<string, { calories: number; logs: number }>();
    mealLogs.forEach((log) => {
      const day = log.mealDate.toISOString().split('T')[0];
      if (!dayMap.has(day)) dayMap.set(day, { calories: 0, logs: 0 });
      const existing = dayMap.get(day)!;
      existing.calories += log.calories;
      existing.logs += 1;
    });

    const tolerance = (user.target?.targetCalories || 2500) * 0.1;

    return Array.from(dayMap.entries()).map(([date, data]) => ({
      date,
      calories: data.calories,
      target: user.target?.targetCalories || 2500,
      compliant:
        data.calories >= (user.target?.targetCalories || 2500) - tolerance &&
        data.calories <= (user.target?.targetCalories || 2500) + tolerance,
      mealCount: data.logs,
    }));
  }

  /**
   * Get progress trend (7-day or 30-day)
   */
  async getProgressTrend(userId: string, days: number = 7) {
    const now = new Date();
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const mealLogs = await this.prisma.mealLog.findMany({
      where: {
        userId,
        mealDate: { gte: startDate, lte: now },
      },
      orderBy: { mealDate: 'asc' },
    });

    // Group by day and calculate daily average
    const dayMap = new Map<
      string,
      { calories: number; protein: number; count: number }
    >();

    mealLogs.forEach((log) => {
      const day = log.mealDate.toISOString().split('T')[0];
      if (!dayMap.has(day)) {
        dayMap.set(day, { calories: 0, protein: 0, count: 0 });
      }
      const existing = dayMap.get(day)!;
      existing.calories += log.calories;
      existing.protein += log.proteinG;
      existing.count += 1;
    });

    return Array.from(dayMap.entries()).map(([date, data]) => ({
      date,
      caloriesPerDay: Math.round(data.calories / data.count),
      proteinPerDay: Math.round(data.protein / data.count),
      mealCount: data.count,
    }));
  }

  /**
   * Get user's achievement badges
   */
  async getAchievements(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        workoutSessions: true,
        mealLogs: true,
        progressions: true,
      },
    });

    const achievements = [];

    // Achievement 1: First week
    if (user.workoutSessions.length > 0 || user.mealLogs.length > 0) {
      achievements.push({
        id: 'week_1',
        label: 'Week 1',
        description: 'Complete your first week',
        icon: 'week',
        unlocked: true,
      });
    }

    // Achievement 2: 30-day streak
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentLogs = user.mealLogs.filter(
      (log) => log.mealDate >= thirtyDaysAgo
    );
    if (recentLogs.length >= 21) {
      // 3 meals/day for 7 days
      achievements.push({
        id: 'streak_30',
        label: '30-Day Streak',
        description: 'Log consistently for 30 days',
        icon: 'streak',
        unlocked: true,
      });
    } else {
      achievements.push({
        id: 'streak_30',
        label: '30-Day Streak',
        description: 'Log consistently for 30 days',
        icon: 'streak',
        unlocked: false,
      });
    }

    // Achievement 3: 50 meals logged
    if (user.mealLogs.length >= 50) {
      achievements.push({
        id: 'meals_50',
        label: '50 Meals',
        description: 'Log 50 meals',
        icon: 'meals',
        unlocked: true,
      });
    } else {
      achievements.push({
        id: 'meals_50',
        label: '50 Meals',
        description: `${user.mealLogs.length}/50 meals logged`,
        icon: 'meals',
        unlocked: false,
      });
    }

    // Achievement 4: Multiple progressions
    if (user.progressions.length >= 10) {
      achievements.push({
        id: 'progressions_10',
        label: '10 Progressions',
        description: 'Progress on 10 different exercises',
        icon: 'progressions',
        unlocked: true,
      });
    } else {
      achievements.push({
        id: 'progressions_10',
        label: '10 Progressions',
        description: `${user.progressions.length}/10 exercises`,
        icon: 'progressions',
        unlocked: false,
      });
    }

    return achievements;
  }
}
