import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { usersRouter } from './modules/users/users.routes';
import { workoutsRouter } from './modules/workouts/workout.routes';

export function createApp(): Express {
  const app = express();

    if (process.env.TRUST_PROXY === 'true') {
      app.set('trust proxy', 1);
    }

    applySecurity(app);

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1', apiLimiter);

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/auth', usersRouter);
  app.use('/api/v1/dashboard', dashboardRouter);
  app.use('/api/v1/workouts', workoutsRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}