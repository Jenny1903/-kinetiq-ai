import { PrismaClient } from '@prisma/client';
import { ApiError } from '../../middleware/errorHandler';

export interface CalorieCalculation {
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
}

export class UsersService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Calculate BMR using Mifflin-St Jeor equationn
   * BMR = Basal Metabolic Rate (calories burned at rest)
   */
  private calculateBMR(
    gender: string,
    age: number,
    heightCm: number,
    weightKg: number,
  ): number {
    if (gender === 'male') {
      return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
    } else if (gender === 'female') {
      return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    } else {
      // Default to average
      return (10 * weightKg + 6.25 * heightCm - 5 * age + 5 +
        (10 * weightKg + 6.25 * heightCm - 5 * age - 161)) / 2;
    }
  }

  //Get activity multiplier based on activity level

  private getActivityMultiplier(activityLevel: string): number {
    switch (activityLevel) {
      case 'sedentary':
        return 1.2;
      case 'lightly_active':
        return 1.375;
      case 'moderate':
        return 1.55;
      case 'very_active':
        return 1.725;
      case 'extra_active':
        return 1.9;
      default:
        return 1.5;
    }
  }

  //Calculate calories and macros based on goal
  calculateCalories(
    gender: string,
    age: number,
    heightCm: number,
    weightKg: number,
    activityLevel: string,
    goal: string,
  ): CalorieCalculation {
    const bmr = Math.round(this.calculateBMR(gender, age, heightCm, weightKg));
    const tdee = Math.round(bmr * this.getActivityMultiplier(activityLevel));

    let targetCalories = tdee;

    // Adjust calories based on goal
    if (goal === 'weight_loss') {
      targetCalories = Math.round(tdee * 0.85); // 15% deficit
    } else if (goal === 'muscle_gain') {
      targetCalories = Math.round(tdee * 1.1); // 10% surplus
    }
    // Otherwise maintain (no adjustment)

    // Macro split (flexible based on goal)
    let proteinPercent = 30;
    let carbsPercent = 40;
    let fatPercent = 30;

    if (goal === 'muscle_gain') {
      proteinPercent = 35; // Higher protein for muscle building
      carbsPercent = 40;
      fatPercent = 25;
    } else if (goal === 'weight_loss') {
      proteinPercent = 35; // Higher protein for satiety
      carbsPercent = 35;
      fatPercent = 30;
    }

    return {
      bmr,
      tdee,
      targetCalories,
      targetProtein: Math.round((targetCalories * proteinPercent) / 100 / 4), // 4 cal/g
      targetCarbs: Math.round((targetCalories * carbsPercent) / 100 / 4), // 4 cal/g
      targetFat: Math.round((targetCalories * fatPercent) / 100 / 9), // 9 cal/g
    };
  }
}