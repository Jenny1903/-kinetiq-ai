//Adapter interface for the third-party food-recognition API.

export interface DetectedFoodItem {
  name: string;
  confidence: number; // 0-1
  estimatedPortionGrams: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface FoodRecognitionResult {
  items: DetectedFoodItem[];
  rawProviderResponse: unknown; // kept for debugging, never sent to the client as-is
}

export interface FoodRecognitionAdapter {
  recognizeFood(imageUrl: string): Promise<FoodRecognitionResult>;
}

export class NotConfiguredFoodRecognitionAdapter implements FoodRecognitionAdapter {
  async recognizeFood(_imageUrl: string): Promise<FoodRecognitionResult> {
    throw new Error(
      'Food recognition provider not yet configured. See Day 0/Day 14 TODO in this file.',
    );
  }
}

export const foodRecognitionAdapter: FoodRecognitionAdapter =
  new NotConfiguredFoodRecognitionAdapter();

