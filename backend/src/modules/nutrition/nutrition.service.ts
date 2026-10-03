/**
 * BMR (Basal Metabolic Rate) is the calories your body burns at rest.
 * TDEE (Total Daily Energy Expenditure) is BMR × activity level multiplier.
 */

export interface CaloriesCalculation {
    bmr: number;
    tdee: number;
    targetCalories: number;
    targetProtein: number;
    targetCarbs: number;
    targetFat: number;
}

enum Gender {
    male = 'male',
    female = 'female',
}

enum ActivityLevel {
    sedentary = 1.2,
    lightly_active = 1.375,
    moderate = 1.55,
    very_active = 1.725,           // ✅
    extremely_active = 1.9,
}

enum Goal {
    weight_loss = 'weight_loss', //kcal deficit
    muscle_gain = 'muscle_gain', //kcal surplus
    recomposition = 'recomposition', //maintenance ( 0 kcal )
    endurance = 'endurance', //maintenance + higher carbs
    general_fitness = 'general_fitness', //slight deficit kcal
}

/**
 * Mifflin-St Jeor equation for BMR.
 * For men: (10 × weight_kg) + (6.25 × height_cm) - (5 × age) + 5
 * For women: (10 × weight_kg) + (6.25 × height_cm) - (5 × age) - 161
 */
function calculateBmr(
    genderStr: string,
    ageYears: number,
    heightCm: number,
    weightKg: number,
):number {
        const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;

        if(genderStr === Gender.male) {
            return Math.round(base + 5);
            }
        return Math.round(base-161);
        }

//Macro Split
function calculateMacros(
    weightKg: number,
    tdee: number,
    goalStr: string,
    ): { proteinG: number; carbsG: number; fatG: number } {
        const weightLb = weightKg * 2.20462;

        //protein grams per target goalStr
        let proteinG: number;
        if (goalStr === Goal.muscle_gain) {
            proteinG = Math.round(weightLb * 1.0); //1g for lb for muscle gain
        } else if (goalStr === Goal.weight_loss) {
          proteinG = Math.round(weightLb * 0.95); // slightly lower, but still high to preserve muscle
        } else {
          proteinG = Math.round(weightLb * 0.8); // 0.8g per lb for general/maintenance
        }

        const proteinCals= proteinG * 4;

        //Fat grams: 0.35 per lb, ~30% of TDEE
        const fatG = Math.round(weightLb * 0.35);
        const fatCals = fatG * 9;

        //Carbs: whatever is left
        const carbCals = Math.max(tdee - proteinCals - fatCals,0);
        const carbsG = Math.round(carbCals / 4);

        return { proteinG, carbsG, fatG };
    }

//input validation: given profile data, return all macro targets
//notify if the input are out of reasonable ranges ( eg. age 200, weight 5kg ).
export function calculateCalories(
    genderStr: string,
    ageYears: number,
    weightKg: number,
    heightCm: number,
    activityLevelStr: string,
    goalStr: string,
    ): CaloriesCalculation {
        //validate inputs
        if (ageYears < 13 || ageYears > 120) {
            throw new Error(`Age ${ageYears} is out of reasonable range (13-120).`);
        }
        if (heightCm < 100 || heightCm > 250) {
           throw new Error(`Height ${heightCm}cm is out of reasonable range (100-250).`);
        }
        if (weightKg < 30 || weightKg > 300) {
            throw new Error(`Weight ${weightKg}kg is out of reasonable range (30-300).`);
        }

const bmr = calculateBmr(genderStr, ageYears, heightCm, weightKg);
const activityMultiplier =
   (ActivityLevel[activityLevelStr as keyof typeof ActivityLevel] as number) || 1.5;
const tdee = Math.round(bmr * activityMultiplier);

//Calorie adjustment based on goal
let targetCalories = tdee;
  if (goalStr === Goal.weight_loss) {
    targetCalories = tdee - 500; //500 kcal deficit = ~1 lb loss per week
  } else if (goalStr === Goal.muscle_gain) {
    targetCalories = tdee + 300; //modest 300 kcal surplus for lean gains
  } else if (goalStr === Goal.general_fitness) {
    targetCalories = tdee - 200; //conservative small deficit
  }
  // recomposition + endurance = maintenance (tdee)

const { proteinG, carbsG, fatG } = calculateMacros(weightKg, targetCalories, goalStr);

return { bmr, tdee, targetCalories, targetProtein: proteinG, targetCarbs: carbsG, targetFat: fatG };
}
