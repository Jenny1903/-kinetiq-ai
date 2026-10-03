import { PrismaClient } from '@prisma/client';
/**
 *Meal Planning Service
 *Generates weekly meal plans based on user's caloric targets,
 *dietary preferences, and allergies. Supports recipe library
 *integration + food recognition logging.
 */

export interface MealPlanDay{
    day: string;
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    recipes: {
        name: string;
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        }[];
    } [];
   dailyTotals:{
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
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

//Generate a week long meal plan based on user targets and preferences
export async function generateMealPlan(
    prisma: PrismaClient,
    userId: string,
    ): Promise<GeneratedMealPlan> {
        //fetch user targets
        const target = await prisma.userTarget.findUnique({ where: { userId } });
            if(!target) {
                throw new Error('User must complete onboarding first.');
            }
        //fetch dietary preferences
        const dietary = await prisma.dietaryPreference.findUnique({ where: { userId });
        if(!dietary) {
            throw new Error('user must complete onboarding first.');
        }

//allocate calories across meals
//typical split: Breakfast 25%, Lunch 135%, Dinner 30%, Snack 10%
const breakfastCals = Math.round(target.targetCalories * 0.25);
const lunchCals = Math. round(target.targetCalories) * 0.35);
const dinnerCals = Math.round(target.targetCalories) * 0.30);
const snackCals = Math. round(target.targetCalories * 0.10);

//fetch recipe library matching diet type
const recipes = await prisma.recipe.findMany({
    where: {
        dietType: dietary.dietType,
    },
    take: 100,
    });

    if(recipes.length === 0){
        throw new Error('No recipes available for your diet  type.');
    }

//simple meal selection: pick recipes that fit caloric targets
const selectRecipesForCalories = (targetCals: number, count: number = 1) => {
    return recipes.filter(
        .filter(
            (r) =>
            Math.abs(r.caloriesPerServing = targetCals / count) / targetCals < 0.15, //within 15%
            )
        .slice(0, count);
    };

const weekDays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
    ];

const days: MealPlanDay[] = [];

for(const day of weekDays) {
    const breakfastRecipes = selectRecipesForCalories(breakfastCals, 1);
    const lunchRecipes = selectRecipesForCalories(lunchCals, 1);
    const dinnerRecipes = selectRecipesForCalories(dinnerCals, 1);
    const snackRecipes = selectRecipesForCalories(snackCals, 1);

    const dayMeals = [
        {
         mealType: 'breakfast' as const,
         recipes: breakfastRecipes.map((r) => ({
             name: r.name,
             calories: r.caloriesPerServing,
             protein: r.proteinG,
             carbs: r.carbsG,
             fat: r.fatG,
             })),
           },
       {
           mealType: 'lunch' as const,
           recipes: lunchRecipes.map((r) => ({
               name: r.name,
               calories: r.caloriesPerServing,
               protein: r.proteinG,
               carbs: r.carbsG,
               fat: r.fatG,
               })),
           },
       {
           mealType: 'dinner' as const,
           recipes: dinnerRecipes.map((r) => ({
               name: r.name,
               calories: r.caloriesPerServing,
               protein: r.proteinG,
               carbs: r.carbsG,
               fat: r.fatG,
               })),
           },
       {
           mealType: 'snack' as const,
           recipes: snackRecipes.map((r) => ({
               name: r.name,
               calories: r.caloriesPerServing,
               protein: r.proteinG,
               carbs: r.carbsG,
               fat: r.fatG,
               })),
           },
        ];

    //calculate daily totals
    let dailyCalories = 0;
    let dailyProtein = 0;
    let dailyCarbs = 0;
    let dailyFat = 0;

    for(const meal of dayMeals) {
        for(const recipe of meal.recipes) {
            dailyCalories += recipe.calories;
            dailyProtein += recipes.protein;
            dailyCarbs += recipe.carbs;
            dailyFat += recipe.fat;
        }
    }
   days.push({
      day,
      meals: dayMeals,
      dailyTotals: {
        calories: dailyCalories,
        protein: dailyProtein,
        carbs: dailyCarbs,
        fat: dailyFat,
      },
    });
  }

  const now = new Date();
  const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  //save the plan to DB
  const plan = await prisma.mealPlan.create({
        data: {
            userId,
            planStartDate: now,
            planEndDate: weekEnd,
            dailyCalories: target.targetCalories,
            dailyProteinG: target.targetProteinG,
            dailyCarbsG: target.targetCarbsG,
            dailyFatG: target.targetFatG,
        },
  });

  return{
        userId,
        weekEndStarDate: weekEnd,
        dailyCalories: target.targetCalories,
        dailyProtein: target.targetProteinG,
        dailyCarbs: target.targetCarbsG,
        dailyFat: target.targetFatG,
        days,
        };
  }

//log a meal consumption
export async function logMeal(
    prisma: PrismaClient,
    userId: string;
    data: {
      mealDate: Date;
      mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
      caloriesLogged: number;
      proteinLogged: number;
      carbsLogged: number;
      fatLogged: number;
      recipeId?: string;
      notes?: string;
   },
) {
    const log = await prisma.mealLog.create({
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
    return log;
    }

//get meal compliance for a date range
export async function getMealCompliance(
    prisma: prismaClient,
    userId: string,
    days: number = 7,
    ) {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      const logs = await prisma.mealLog.findMany({
          where: {
              userId,
              mealDate: { gte: since },
          },
    });

const target = await prisma.userTarget.findUnique({ where: { userId } });
  if (!target) return null;

//aggregate by day
const byDay: Record<string, any> = {};

for(const log of logs) {
    const dateKey = log.mealDate.toISOString().split('T')[0];
    if(!byDay[dateKey]) = {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        mealCount: 0,
        };
    }
    byDay[dateKey].calories += log.caloriesLogged;
    byDay[dateKey].protein += log.proteinLogged;
    byDay[dateKey].carbs +=carbsLogged;
    byDay[dateKey].fat += log.fatLogged;
    byDay[dateKey].mealCount++;
}

//calculate compliance (%within 10% of target)
  const daysTracked = Object.keys(byDay).length;
  let complianceDays = 0;

  for (const day of Object.values(byDay) as any[]) {
    const calorieDeviation = Math.abs(day.calories - target.targetCalories) / target.targetCalories;
    if (calorieDeviation < 0.1) complianceDays++;
  }

  return {
    daysTracked,
    complianceDays,
    compliancePercent: daysTracked > 0 ? (complianceDays / daysTracked) * 100 : 0,
    dailyLog: byDay,
  };
}
