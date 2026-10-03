import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { DashboardService } from './dashboard.service';

/**
 * Handles all dashboard summary and analytics endpoints
 */

export class DashboardController {
  private dashboardService = new DashboardService();

  /**
   * GET /api/v1/dashboard/summary
   * Returns weekly dashboard summary: compliance, macros, workouts, meals, achievements
   */
  getSummaryHandler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!; // Set by auth middleware

    const summary = await this.dashboardService.getWeeklySummary(userId);

    res.status(200).json({
      status: 'success',
      data: summary,
    });
  });

  /**
   * GET /api/v1/dashboard/compliance
   * Returns detailed compliance report (daily breakdown for past week)
   */
  getComplianceHandler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const compliance = await this.dashboardService.getWeeklyCompliance(userId);

    res.status(200).json({
      status: 'success',
      data: compliance,
    });
  });

  /**
   * GET /api/v1/dashboard/progress
   * Returns 7-day progress trend (weight, calories, compliance)
   */
  getProgressHandler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const days = parseInt(req.query.days as string) || 7;

    const progress = await this.dashboardService.getProgressTrend(userId, days);

    res.status(200).json({
      status: 'success',
      data: progress,
    });
  });

  /**
   * GET /api/v1/dashboard/achievements
   * Returns user's achievement badges
   */
  getAchievementsHandler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    const achievements = await this.dashboardService.getAchievements(userId);

    res.status(200).json({
      status: 'success',
      data: achievements,
    });
  });
}
