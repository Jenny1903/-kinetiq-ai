import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import{ completeOnboardingHandler, getUserTargetsHandler } from './users.controller';
import { completeOnboardingSchema } from './onboarding.schemas';

export const usersRouter = Router();
// All routes require authentication
usersRouter.use(authenticate);

usersRouter.post(
  '/onboarding/complete',
  validateBody(completeOnboardingSchema),
  asyncHandler(completeOnboardingHandler),
);

usersRouter.get('/targets', asyncHandler(getUserTargetsHandler));
