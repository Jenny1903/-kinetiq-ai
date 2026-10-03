import { Router } from 'express';
import { validateBody } from '../../middleware/validateRequest';
import { loginLimiter, refreshLimiter, registerLimiter } from '../../middleware/security';
import { asyncHandler } from '../../utils/asyncHandler';
import { loginHandler, logoutHandler, refreshHandler, registerHandler } from './auth.controller';
import { loginSchema, refreshSchema, registerSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', registerLimiter, validateBody(registerSchema), asyncHandler(registerHandler));
authRouter.post('/login', loginLimiter, validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post('/refresh', refreshLimiter, validateBody(refreshSchema), asyncHandler(refreshHandler));
authRouter.post('/logout', validateBody(refreshSchema), asyncHandler(logoutHandler));