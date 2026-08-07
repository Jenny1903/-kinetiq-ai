import { Router } from 'express';
import { validateBody } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import { loginHandler, logoutHandler, refreshHandler, registerHandler } from './auth.controller';
import { loginSchema, refreshSchema, registerSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), asyncHandler(registerHandler));
authRouter.post('/login', validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post('/refresh', validateBody(refreshSchema), asyncHandler(refreshHandler));
authRouter.post('/logout', validateBody(refreshSchema), asyncHandler(logoutHandler));
