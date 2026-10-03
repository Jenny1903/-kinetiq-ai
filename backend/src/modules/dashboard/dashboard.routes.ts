import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/authenticate';

/**
 * All endpoints protected by authentication
 * Base path: /api/v1/dashboard
 */

export const dashboardRouter = Router();
const controller = new DashboardController();

// All routes require authentication
dashboardRouter.use(authenticate);

/**
 * GET /api/v1/dashboard/summary
 * Returns weekly summary: compliance, macros, workouts, meals, achievements
 */
dashboardRouter.get('/summary', controller.getSummaryHandler);

/**
 * GET /api/v1/dashboard/compliance
 * Returns daily compliance breakdown for past week
 */
dashboardRouter.get('/compliance', controller.getComplianceHandler);

/**
 * GET /api/v1/dashboard/progress?days=7
 * Returns progress trend (daily averages)
 */
dashboardRouter.get('/progress', controller.getProgressHandler);

/**
 * GET /api/v1/dashboard/achievements
 * Returns user's achievement badges
 */
dashboardRouter.get('/achievements', controller.getAchievementsHandler);
