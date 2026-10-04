import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import { mealPlanSchema, logMealSchema, recognizeFoodSchema } from './nutrition.schemas';

export const nutritionRouter = Router();

//All routes require authentication
nutritionRouter.use(authenticate);

//POST plan meal
nutritionRouter.post(
  '/meals/plan',
  validateBody(mealPlanSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: { meals: [] } }); // Placeholder
  }),
);

//POST log meal
nutritionRouter.post(
  '/meals/log',
  validateBody(logMealSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: { logged: true } }); // Placeholder
  }),
);

//POST recognize food (image upload)
nutritionRouter.post(
  '/meals/recognize',
  validateBody(recognizeFoodSchema),
  asyncHandler(async (req, res) => {
    res.status(200).json({
      data: {
        food: 'Chicken breast',
        calories: 165,
        protein: 31,
        carbs: 0,
        fat: 3.6,
      },
    }); // Placeholder
  }),
);

//GET compliance
nutritionRouter.get('/compliance', asyncHandler(async (req, res) => {
  res.json({ data: { compliance: 0 } }); // Placeholder
}));