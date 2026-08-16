import { describe, expect, it } from 'vitest';
import { calculateCalories } from '../../src/modules/nutrition/nutrition.service';

describe('calculateCalories (BMR/TDEE + macro targets)', () => {

it('calculates BMR correctly for a 180lb male, 5\'10", 30yo, moderate activity', () => {
//Male, 30 years, 178cm (~5'10"), 82kg (~180lb)
//Expected BMR around 1800-1900 kcal
const result = calculateCalories('male', 30, 178, 82, 'moderate', 'general_fitness');

expect(result.bmr).toBeGreaterThan(1700);
expect(result.bmr).toBeLessThan(2000);
expect(result.tdee).toBeGreaterThan(result.bmr); // TDEE > BMR always
expect(result.tdee).toBeLessThan(result.bmr * 2); // but not unreasonably so
});

it('calculates BMR correctly for a 130lb female, 5\'5", 25yo, lightly active', () => {
//Female, 25 years, 165cm (~5'5"), 59kg (~130lb)
//Expected BMR around 1350-1450 kcal
const result = calculateCalories('female', 25, 165, 59, 'lightly_active', 'weight_loss');

expect(result.bmr).toBeGreaterThan(1200);
expect(result.bmr).toBeLessThan(1600);
expect(result.tdee).toBeGreaterThan(result.bmr);
});

it('applies activity level multipliers', () => {
const sedentary = calculateCalories('male', 30, 178, 82, 'sedentary', 'general_fitness');
const lightly = calculateCalories('male', 30, 178, 82, 'lightly_active', 'general_fitness');
const moderate = calculateCalories('male', 30, 178, 82, 'moderate', 'general_fitness');
const very = calculateCalories('male', 30, 178, 82, 'very_active', 'general_fitness');

expect(sedentary.tdee).toBeLessThan(lightly.tdee);
expect(lightly.tdee).toBeLessThan(moderate.tdee);
expect(moderate.tdee).toBeLessThan(very.tdee);
});

it('applies calorie adjustments based on goal', () => {
const base = calculateCalories('male', 30, 178, 82, 'moderate', 'general_fitness');
const loss = calculateCalories('male', 30, 178, 82, 'moderate', 'weight_loss');
const gain = calculateCalories('male', 30, 178, 82, 'moderate', 'muscle_gain');
const maintenance = calculateCalories('male', 30, 178, 82, 'moderate', 'recomposition');

//weight_loss should be deficit (lower than maintenance)
expect(loss.targetCalories).toBeLessThan(base.targetCalories);

//muscle_gain should be surplus
expect(gain.targetCalories).toBeGreaterThan(maintenance.targetCalories);

//recomposition should be ~= tdee
expect(maintenance.targetCalories).toBeCloseTo(maintenance.tdee, -2);
});

it('calculates macros totaling back to target calories (roughly)', () => {
const result = calculateCalories('male', 30, 178, 82, 'moderate', 'muscle_gain');
const totalCals = result.targetProtein * 4 + result.targetCarbs * 4 + result.targetFat * 9;

//Should be close to target (within 50 kcal due to rounding)
expect(Math.abs(totalCals - result.targetCalories)).toBeLessThan(50);
});

it('assigns higher protein for muscle_gain goal', () => {
const loss = calculateCalories('male', 30, 178, 82, 'moderate', 'weight_loss');
const gain = calculateCalories('male', 30, 178, 82, 'moderate', 'muscle_gain');

//Muscle gain should have higher protein target
expect(gain.targetProtein).toBeGreaterThan(loss.targetProtein);
});

it('rejects unreasonable age values', () => {
expect(() => calculateCalories('male', 12, 178, 82, 'moderate', 'general_fitness')).toThrow();
expect(() => calculateCalories('male', 121, 178, 82, 'moderate', 'general_fitness')).toThrow();
});

it('rejects unreasonable height values', () => {
expect(() => calculateCalories('male', 30, 50, 82, 'moderate', 'general_fitness')).toThrow();
expect(() => calculateCalories('male', 30, 300, 82, 'moderate', 'general_fitness')).toThrow();
});

it('rejects unreasonable weight values', () => {
expect(() => calculateCalories('male', 30, 178, 20, 'moderate', 'general_fitness')).toThrow();
expect(() => calculateCalories('male', 30, 178, 400, 'moderate', 'general_fitness')).toThrow();
});
});
