import { z } from 'zod';

export const completeOnboardingSchema = z
    .object({
      age: z.number().int().min(13).max(120),
      gender: z.enum(['male', 'female', 'prefer_not_to_say']),
      heightCm: z.number().min(100).max(250),
      weightKg: z.number().min(30).max(300),
      fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']),
      goal: z.enum([
          'weight_loss',
          'muscle_gain',
          'recomposition',
          'endurance',
          'general_fitness',
      ]),
      activityLevel: z.enum(['sedentary', 'lightly_active', 'moderate', 'very_active', 'extremely_active']),
      equipmentAccess: z.enum(['none', 'home_basic', 'full_gym']),
      sessionMinutes: z.number().int().min(15).max(300),
      daysPerWeek: z.number().int().min(1).max(7),
      //Dietary Preferences
      dietType: z.enum(['omnivore', 'vegetarian', 'vegan', 'keto', 'paleo', 'low_carb']),
      allergies: z.array(z.string()).optional().default([]),
      restrictions: z.array(z.string()).optional().default([]),
      mealsPerDay:  z.number().int().min(1).max(6).default(3),
    })
    .strict();

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;