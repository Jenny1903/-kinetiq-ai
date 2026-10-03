import { PrismaClient, Recipe } from '@prisma/client';
/**
 *Meal Planning Service
 *Generates weekly meal plans based on user's caloric targets,
 *dietary preferences, and allergies. Supports recipe library
 *integration + food recognition logging.
 */

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface PlannedRecipe {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlannedMeal {
  mealType: MealType;
  recipes: PlannedRecipe[];
}

export interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealPlanDay {
  day: string;
  meals: PlannedMeal[];
  dailyTotals: DailyTotals;
}

export interface GeneratedMealPlan {
  userId: string;
  weekStartDate: Date;
  weekEndDate: Date;
  dailyCalories: number;
  dailyProtein: number;
  dailyCarbs: number;
  dailyFat: number;
  days: MealPlanDay[];
}

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

//the typical split of the day's calories
const MEAL_SPLIT: Record<MealType, number> = {
  breakfast: 0.25,
  lunch: 0.35,
  dinner: 0.3,
  snack: 0.1,
};

/**
 * Safety filter: drop recipes that mention an allergen / restriction.
 * Matches against the recipe name and its ingredient lines. This is a plain
 * text match ("peanut" will catch "peanut butter" but not every synonym), so treat it as a first line of defence, not a medical guarantee.
 */
function isSafeRecipe(recipe: Recipe, blocked: string[]): boolean {
  if (blocked.length === 0) return true;
  const haystack = `${recipe.name} ${recipe.ingredients.join(' ')}`.toLowerCase();
  return !blocked.some((b) => haystack.includes(b));
}

// Pick a recipe near the calorie target, rotating by day for variety
function pickRecipe(recipes: Recipe[], targetCals: number, dayIndex: number): Recipe | null {
  if (recipes.length === 0) return null;

  const withinRange = recipes.filter(
    (r) => Math.abs(r.caloriesPerServing - targetCals) / targetCals <= 0.15,
  );

  const pool =
    withinRange.length > 0
      ? withinRange
      : [...recipes]
          .sort(
            (a, b) =>
              Math.abs(a.caloriesPerServing - targetCals) -
              Math.abs(b.caloriesPerServing - targetCals),
          )
          .slice(0, 3);

  return pool[dayIndex % pool.length];
}

function toPlanned(recipe: Recipe | null): PlannedRecipe[] {
  if (!recipe) return [];
  return [
    {
      name: recipe.name,
      calories: recipe.caloriesPerServing,
      protein: recipe.proteinG,
      carbs: recipe.carbsG,
      fat: recipe.fatG,
    },
  ];
}

//generating a week-long meal plan based on user targets and preferences
export async function generateMealPlan(
  prisma: PrismaClient,
  userId: string,
): Promise<GeneratedMealPlan> {
  const target = await prisma.userTarget.findUnique({ where: { userId } });
  if (!target) {
    throw new Error('User must complete onboarding first.');
  }

  const dietary = await prisma.dietaryPreference.findUnique({ where: { userId } });
  if (!dietary) {
    throw new Error('User must complete onboarding first.');
  }

  // Lowercased, trimmed, empty strings removed (the app can send [''] for "none")
  const blocked = [...(dietary.allergies ?? []), ...(dietary.restrictions ?? [])]
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0);

  const allRecipes = await prisma.recipe.findMany({
    where: { dietType: dietary.dietType },
    take: 100,
  });
  const recipes = allRecipes.filter((r) => isSafeRecipe(r, blocked));

  if (recipes.length === 0) {
    throw new Error('No recipes available for your diet type and allergies.');
  }

  const mealTypes = Object.keys(MEAL_SPLIT) as MealType[];
  const days: MealPlanDay[] = [];

  WEEK_DAYS.forEach((day, dayIndex) => {
    const meals: PlannedMeal[] = mealTypes.map((mealType) => {
      const targetCals = Math.round(target.targetCalories * MEAL_SPLIT[mealType]);
      return {
        mealType,
        recipes: toPlanned(pickRecipe(recipes, targetCals, dayIndex)),
      };
    });

    const dailyTotals: DailyTotals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    for (const meal of meals) {
      for (const recipe of meal.recipes) {
        dailyTotals.calories += recipe.calories;
        // BUG FIX: was `recipes.protein` (the whole array) instead of `recipe.protein`
        dailyTotals.protein += recipe.protein;
        dailyTotals.carbs += recipe.carbs;
        dailyTotals.fat += recipe.fat;
      }
    }

    days.push({ day, meals, dailyTotals });
  });

  const weekStartDate = new Date();
  const weekEndDate = new Date(weekStartDate.getTime() + 7 * 24 * 60 * 60 * 1000);

  //save the plan header to the DB
  await prisma.mealPlan.create({
    data: {
      userId,
      planStartDate: weekStartDate,
      planEndDate: weekEndDate,
      dailyCalories: target.targetCalories,
      dailyProteinG: target.targetProteinG,
      dailyCarbsG: target.targetCarbsG,
      dailyFatG: target.targetFatG,
    },
  });

  return {
    userId,
    weekStartDate,
    weekEndDate,
    dailyCalories: target.targetCalories,
    dailyProtein: target.targetProteinG,
    dailyCarbs: target.targetCarbsG,
    dailyFat: target.targetFatG,
    days,
  };
}

// Log a meal consumption
export async function logMeal(
  prisma: PrismaClient,
  userId: string,
  data: {
    mealDate: Date;
    mealType: MealType;
    caloriesLogged: number;
    proteinLogged: number;
    carbsLogged: number;
    fatLogged: number;
    recipeId?: string;
    notes?: string;
  },
) {
  return prisma.mealLog.create({
    data: {
      userId,
      mealDate: data.mealDate,
      mealType: data.mealType,
      caloriesLogged: data.caloriesLogged,
      proteinLogged: data.proteinLogged,
      carbsLogged: data.carbsLogged,
      fatLogged: data.fatLogged,
      recipeId: data.recipeId,
      notes: data.notes,
    },
  });
}

interface DayTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealCount: number;
}

//meal compliance for a date range (a day is compliant if within 10% of target calories)
export async function getMealCompliance(
  prisma: PrismaClient,
  userId: string,
  days: number = 7,
) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const logs = await prisma.mealLog.findMany({
    where: { userId, mealDate: { gte: since } },
  });

  const target = await prisma.userTarget.findUnique({ where: { userId } });
  if (!target) return null;

  //aggregated by day
  const byDay: Record<string, DayTotals> = {};

  for (const log of logs) {
    const dateKey = log.mealDate.toISOString().split('T')[0];
    if (!byDay[dateKey]) {
      byDay[dateKey] = { calories: 0, protein: 0, carbs: 0, fat: 0, mealCount: 0 };
    }
    byDay[dateKey].calories += log.caloriesLogged;
    byDay[dateKey].protein += log.proteinLogged;
    byDay[dateKey].carbs += log.carbsLogged;
    byDay[dateKey].fat += log.fatLogged;
    byDay[dateKey].mealCount++;
  }

  const daysTracked = Object.keys(byDay).length;
  let complianceDays = 0;

  for (const day of Object.values(byDay)) {
    const deviation = Math.abs(day.calories - target.targetCalories) / target.targetCalories;
    if (deviation < 0.1) complianceDays++;
  }

  return {
    daysTracked,
    complianceDays,
    compliancePercent: daysTracked > 0 ? (complianceDays / daysTracked) * 100 : 0,
    dailyLog: byDay,
  };
}