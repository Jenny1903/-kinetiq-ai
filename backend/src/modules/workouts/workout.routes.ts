import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';

export const workoutsRouter = Router();

workoutsRouter.get('/', authenticate, async (_req, res) => {
  res.json({
    message: 'Workouts endpoint',
  });
});