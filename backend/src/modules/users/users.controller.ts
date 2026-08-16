import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';
import { calculateCalories } from '../nutrition/nutrition.service';
import { CompleteOnboardingInput } from './onboarding.schemas';

export async function completeOnboardingHandler(req: Request, res: Response): Promise<void> {
    const userId = req.userId;
    if(!userId) {
        throw new ApiError(401, 'UNAUTHORIZED', 'Must be logged in.');
    }

    const input = req.body as CompleteOnboardingInput;

    //Ensure they haven't already completed onboarding
    const existing = await prisma.userProfile.findUnique({where: { userId } });
    if (existing) {
        throw new ApiError(400, 'ALREADY_ONBOARDED', 'Onboarding already completed.');
    }

    //calculate calories & macro targets
    let calculation;
    try{
        calculation = calculateCalories(
            input.gender === 'prefer_not_to_say' ? 'male' : input.gender,
            input.age,
            input.heightCm,
            input.weightKg,
            input.activityLevel,
            input.goal,
        );
    } catch (err){
      throw new ApiError(400, 'INVALID_PROFILE', (err as Error).message);
    }

    //save in a transaction(all ot nothing)
    const [profile, ,target] = await prisma.$transaction([
        prisma.userProfile.create({
            data: {
                userId,
                age: input.age,
                gender: input.gender,
                heightCm: input.heightCm,
                weightKg: input.weightKg,
                fitnessLevel: input.fitnessLevel,
                goal: input.goal,
                activityLevel: input.activityLevel,
                equipmentAccess: input.equipmentAccess,
                sessionMinutes: input.sessionMinutes,
                daysPerWeek: input.daysPerWeek,
            },
        }),
        prisma.dietaryPreference.create({
           data: {
                userId,
                dietType: input.dietType,
                allergies: input.allergies,
                restrictions: input.restrictions,
                mealsPerDay: input.mealsPerDay,
                },
        }),
        prisma.userTarget.create({
            data: {
                userId,
                bmr: calculation.bmr,
                tdee: calculation.tdee,
                targetCalories: calculation.targetCalories,
                targetProteinG: calculation.targetProtein,
                targetCarbsG: calculation.targetCarbs,
                targetFatG: calculation.targetFat,
            },
        }),
    ]);

    res.status(201).json({
        profile: {
            age: profile.age,
            gender: profile.gender,
            goal: profile.goal,
        },
        targets: {
            bmr: target.bmr,
            tdee: target.tdee,
            calories: target.targetCalories,
            protein: target.targetProteinG,
            carbs: target.targetCarbsG,
            fat: target.targetFatG,
        },
    });
}

export async function getUserTargetsHandler(req: Request, res: Response): Promise<void> {
    const userId = req.userId;
    if(!userId){
        throw new ApiError(401, 'UNAUTHORIZED', 'must be logged in.');
        }

    const target = await prisma.userTarget.findUnique({ where: { userId } });
    if(!target){
        throw new ApiError(404, 'NOT_FOUND', 'User has not completed onboarding yet.');
        }

    res.status(200).json({
        bmr: target.bmr,
        tdee: target.tdee,
        calories: target.targetCalories,
        protein: target.targetProteinG,
        carbs: target.targetCarbsG,
        fat: target.targetFatG,
        });
}


















