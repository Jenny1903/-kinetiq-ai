import axios from 'axios';

//Food recognition Adapter
//Abstract away third-party food recognition API
export interface RecognizedFood {
    name: string:
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    quantity?: string; //"100g" or "1 cup"
}

export interface FoodRecognitionResult{
    name: RecognizedFood[];
    totalCalories: number;
    totalProtein: number;
    totalCCarbs: number;
    totalFat: number;
    confidence: number; //0.0 - 1.0
    apiProvider: string;
}

//LogMeal API integration
export async function recognizeWithLogMeal(imageUrl: string): Promise<FoodRecognitionResult>{
 const apiKey = process.env.FOOD_RECOGNITION_API_KEY;
 if(!apiKey) throw new Error('LogMeal API Key not configured');

 try{
     const response = await axios.post(
         'https://api.logmeal.es/v2/recognition/file',
         {url: imageUrl},
         { headers: { Authorization: `Bearer ${apiKey}`},
         );

     const items = response.data.recognition_results || [];
     const foods: RecognizedFood[] = [];

     //stacking the items in an empty array above
     for ( const item of items) { // Looping through raw API array
         foods.push({ //adding it into local clean array
             name: item.name || 'Unknown',
             calories: item.nutrition?.calories || 0,
             protein: item.nutrition?.protein || 0,
             carbs: item.nutrition?.carbohydrates || 0,
             fat: item.nutrition?.fat || 0,
             });
         }

     const totals = {
         calories: foods,reduce((sum, f) => sum + f.calories, 0),
         protein: foods.reduce((sum, f) => sum + f.protein, 0),
         carbs: foods.reduce((sum, f) => sum + f.carbs, 0),
         fat: foods.reduce((sum, f) => sum + f.fat, 0),
         };

     return {
           foods,
           totalCalories: totals.calories,
           totalProtein: totals.protein,
           totalCarbs: totals.carbs,
           totalFat: totals.fat,
           confidence: response.data.confidence || 0.7,
           apiProvider: 'logmeal',
         };
       } catch (error) {
         throw new Error(`LogMeal API error: ${(error as Error).message}`);
       }
     }
//CalorieMama API integration
export async function recognizeWithCalorieMama(imageUrl: string): Promise<FoodRecognitionResult>{
    const apiKey = process.env.FOOD_RECOGNITION_API_KEY;
    if(!apiKey) throw new Error('CalorieMama API Key not configured');

    try{
        const response = await axios.post(
            'https://caloriemania.ai/api/v1/recognize',
            {url: imageUrl},
            { headers: Authorization: `Bearer ${apiKey}`},
            );

        const items = response.data.recognition_results || [];
        const food = recognizedFood[] = [];

        for (const item of items) {
              foods.push({
                name: item.foodName,
                calories: item.caloriesPerServing || 0,
                protein: item.proteinG || 0,
                carbs: item.carbsG || 0,
                fat: item.fatG || 0,
                quantity: item.quantity,
              });
            }

            const totals = {
              calories: foods.reduce((sum, f) => sum + f.calories, 0),
              protein: foods.reduce((sum, f) => sum + f.protein, 0),
              carbs: foods.reduce((sum, f) => sum + f.carbs, 0),
              fat: foods.reduce((sum, f) => sum + f.fat, 0),
            };

            return {
              foods,
              totalCalories: totals.calories,
              totalProtein: totals.protein,
              totalCarbs: totals.carbs,
              totalFat: totals.fat,
              confidence: response.data.confidence || 0.7,
              apiProvider: 'caloriemania',
            };
          } catch (error) {
            throw new Error(`CalorieMama API error: ${(error as Error).message}`);
          }
    }

//main entry: recognize food from image
//routes to the configured provider

export async function recognizedFood(imageUrl: string): Promise<FoodRecognitionResult> {
    const provider = process.env.FOOD_RECOGNITION_PROVIDER || 'logmeal';

      if (provider === 'logmeal') {
        return recognizeWithLogMeal(imageUrl);
      } else if (provider === 'caloriemania') {
        return recognizeWithCalorieMama(imageUrl);
      } else {
        throw new Error(`Unknown food recognition provider: ${provider}`);
      }
}