import axios from 'axios';

//Food recognition Adapter
//Abstract away third-party food recognition API
export interface RecognizedFood {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity?: string; // "100g" or "1 cup"
}

export interface FoodRecognitionResult {
  foods: RecognizedFood[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  confidence: number; // 0.0 - 1.0
  apiProvider: string;
}

const LOGMEAL_BASE_URL = 'https://api.logmeal.com';
const REQUEST_TIMEOUT_MS = 20000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function recognizeWithLogMeal(
  image: Buffer,
  mimeType: string = 'image/jpeg',
): Promise<FoodRecognitionResult> {
  const apiKey = process.env.FOOD_RECOGNITION_API_KEY;
  if (!apiKey) throw new Error('Food recognition API key not configured');

  if (image.length === 0 || image.length > MAX_IMAGE_BYTES) {
    throw new Error('Image must be between 1 byte and 5 MB');
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    throw new Error('Unsupported image type');
  }

  const headers = { Authorization: `Bearer ${apiKey}` };

  try {
    //step 1: recognise the foods in the image
    const form = new FormData();
    form.append('image', new Blob([new Uint8Array(image)], { type: mimeType }), 'meal.jpg');

    const segmentation = await axios.post(
      `${LOGMEAL_BASE_URL}/v2/image/segmentation/complete`,
      form,
      { headers, timeout: REQUEST_TIMEOUT_MS },
    );

    const imageId = segmentation.data?.imageId;
    if (imageId === undefined || imageId === null) {
      throw new Error('No imageId returned by provider');
    }

    ///names of detected items (best guess per item)
    const segments: any[] = segmentation.data?.segmentation_results ?? [];
    const foods: RecognizedFood[] = segments.map((seg) => ({
      name: seg?.recognition_results?.[0]?.name ?? 'Unknown',
      //note: Per-item nutrition isn't returned by this call; totals come from step 2
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    }));

    const topProbability: number = segments[0]?.recognition_results?.[0]?.prob ?? 0.7;

    //step 2: nutrition for the recognised image
    const nutrition = await axios.post(
      `${LOGMEAL_BASE_URL}/v2/nutrition/recipe/nutritionalInfo`,
      { imageId },
      { headers, timeout: REQUEST_TIMEOUT_MS },
    );

    const info = nutrition.data?.nutritional_info ?? {};
    const nutrients = info.totalNutrients ?? {};

    return {
      foods,
      totalCalories: Math.round(info.calories ?? 0),
      totalProtein: Math.round(nutrients.PROCNT?.quantity ?? 0),
      totalCarbs: Math.round(nutrients.CHOCDF?.quantity ?? 0),
      totalFat: Math.round(nutrients.FAT?.quantity ?? 0),
      confidence: topProbability,
      apiProvider: 'logmeal',
    };
  } catch (error) {
    // Don't echo provider payloads or headers: they can contain your API key.
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    throw new Error(`LogMeal API error${status ? ` (HTTP ${status})` : ''}`);
  }
}

//main section: recognisingg th efood from an uploaded image, via the configured provider
export async function recognizeFood(
  image: Buffer,
  mimeType?: string,
): Promise<FoodRecognitionResult> {
  const provider = process.env.FOOD_RECOGNITION_PROVIDER || 'logmeal';

  if (provider === 'logmeal') {
    return recognizeWithLogMeal(image, mimeType);
  }
  throw new Error(`Unknown food recognition provider: ${provider}`);
}