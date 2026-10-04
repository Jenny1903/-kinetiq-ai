/*
  Warnings:

  - You are about to alter the column `height_cm` on the `user_profiles` table. The data in that column could be lost. The data in that column will be cast from `Decimal(5,2)` to `Integer`.
  - You are about to alter the column `weight_kg` on the `user_profiles` table. The data in that column could be lost. The data in that column will be cast from `Decimal(5,2)` to `DoublePrecision`.
  - A unique constraint covering the columns `[token_hash]` on the table `refresh_tokens` will be added. If there are existing duplicate values, this will fail.
  - Made the column `age` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `gender` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `height_cm` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `weight_kg` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `fitness_level` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `goal` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `activity_level` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `equipment_access` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `session_minutes` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.
  - Made the column `days_per_week` on table `user_profiles` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "MuscleGroup" AS ENUM ('chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'legs', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'full_body');

-- CreateEnum
CREATE TYPE "ExerciseDifficulty" AS ENUM ('beginner', 'intermediate', 'advanced');

-- CreateEnum
CREATE TYPE "EquipmentType" AS ENUM ('bodyweight', 'barbell', 'dumbbell', 'kettlebell', 'cable', 'machine', 'resistance_band', 'medicine_ball');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('breakfast', 'lunch', 'dinner', 'snack');

-- DropIndex
DROP INDEX "refresh_tokens_token_hash_idx";

-- AlterTable
ALTER TABLE "user_profiles" ALTER COLUMN "age" SET NOT NULL,
ALTER COLUMN "gender" SET NOT NULL,
ALTER COLUMN "height_cm" SET NOT NULL,
ALTER COLUMN "height_cm" SET DATA TYPE INTEGER,
ALTER COLUMN "weight_kg" SET NOT NULL,
ALTER COLUMN "weight_kg" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "fitness_level" SET NOT NULL,
ALTER COLUMN "goal" SET NOT NULL,
ALTER COLUMN "activity_level" SET NOT NULL,
ALTER COLUMN "equipment_access" SET NOT NULL,
ALTER COLUMN "session_minutes" SET NOT NULL,
ALTER COLUMN "days_per_week" SET NOT NULL;

-- CreateTable
CREATE TABLE "exercises" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "muscleGroups" "MuscleGroup"[],
    "difficulty" "ExerciseDifficulty" NOT NULL,
    "equipment" "EquipmentType"[],
    "rep_range" TEXT,
    "rest_seconds" INTEGER,
    "video_url" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "workout_date" TIMESTAMP(3) NOT NULL,
    "split_focus" TEXT NOT NULL,
    "completed_at" TIMESTAMP(3),
    "duration_minutes" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_exercise_logs" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "exercise_id" TEXT NOT NULL,
    "planned_sets" INTEGER NOT NULL,
    "planned_reps" TEXT NOT NULL,
    "completed_sets" INTEGER,
    "actual_reps" TEXT,
    "weight" DECIMAL(65,30),
    "rpe" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_exercise_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_progressions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "exercise_id" TEXT NOT NULL,
    "last_weight" DECIMAL(65,30) NOT NULL,
    "current_weight" DECIMAL(65,30) NOT NULL,
    "progression_date" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workout_progressions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "ingredients" TEXT[],
    "instructions" TEXT,
    "servings" INTEGER NOT NULL DEFAULT 1,
    "calories_per_serving" INTEGER NOT NULL,
    "protein_g" INTEGER NOT NULL,
    "carbs_g" INTEGER NOT NULL,
    "fat_g" INTEGER NOT NULL,
    "prep_time_minutes" INTEGER,
    "cook_time_minutes" INTEGER,
    "diet_type" "DietType" NOT NULL,
    "image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recipes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meals" (
    "id" TEXT NOT NULL,
    "recipe_id" TEXT,
    "meal_type" "MealType" NOT NULL,
    "name" TEXT NOT NULL,
    "calories_total" INTEGER NOT NULL,
    "protein_g" INTEGER NOT NULL,
    "carbs_g" INTEGER NOT NULL,
    "fat_g" INTEGER NOT NULL,
    "servings" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_plans" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "plan_start_date" TIMESTAMP(3) NOT NULL,
    "plan_end_date" TIMESTAMP(3) NOT NULL,
    "daily_calories" INTEGER NOT NULL,
    "daily_protein_g" INTEGER NOT NULL,
    "daily_carbs_g" INTEGER NOT NULL,
    "daily_fat_g" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meal_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_logs" (
    "id" TEXT NOT NULL,
    "meal_plan_id" TEXT,
    "user_id" TEXT NOT NULL,
    "meal_id" TEXT,
    "recipe_id" TEXT,
    "meal_date" TIMESTAMP(3) NOT NULL,
    "meal_type" "MealType" NOT NULL,
    "calories_logged" INTEGER NOT NULL,
    "protein_logged" INTEGER NOT NULL,
    "carbs_logged" INTEGER NOT NULL,
    "fat_logged" INTEGER NOT NULL,
    "servings" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meal_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_recognition_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "recognized_items" TEXT[],
    "calories_estimate" INTEGER NOT NULL,
    "protein_estimate" INTEGER NOT NULL,
    "carbs_estimate" INTEGER NOT NULL,
    "fat_estimate" INTEGER NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "api_provider" TEXT NOT NULL,
    "is_logged" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "food_recognition_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exercises_difficulty_idx" ON "exercises"("difficulty");

-- CreateIndex
CREATE INDEX "workout_sessions_user_id_workout_date_idx" ON "workout_sessions"("user_id", "workout_date");

-- CreateIndex
CREATE INDEX "session_exercise_logs_session_id_idx" ON "session_exercise_logs"("session_id");

-- CreateIndex
CREATE INDEX "session_exercise_logs_exercise_id_idx" ON "session_exercise_logs"("exercise_id");

-- CreateIndex
CREATE INDEX "workout_progressions_user_id_exercise_id_idx" ON "workout_progressions"("user_id", "exercise_id");

-- CreateIndex
CREATE INDEX "recipes_diet_type_idx" ON "recipes"("diet_type");

-- CreateIndex
CREATE INDEX "meals_meal_type_idx" ON "meals"("meal_type");

-- CreateIndex
CREATE INDEX "meal_plans_user_id_plan_start_date_idx" ON "meal_plans"("user_id", "plan_start_date");

-- CreateIndex
CREATE INDEX "meal_logs_user_id_meal_date_idx" ON "meal_logs"("user_id", "meal_date");

-- CreateIndex
CREATE INDEX "meal_logs_meal_plan_id_idx" ON "meal_logs"("meal_plan_id");

-- CreateIndex
CREATE INDEX "food_recognition_logs_user_id_created_at_idx" ON "food_recognition_logs"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_exercise_logs" ADD CONSTRAINT "session_exercise_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "workout_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_exercise_logs" ADD CONSTRAINT "session_exercise_logs_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_progressions" ADD CONSTRAINT "workout_progressions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_progressions" ADD CONSTRAINT "workout_progressions_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meals" ADD CONSTRAINT "meals_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_plans" ADD CONSTRAINT "meal_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_logs" ADD CONSTRAINT "meal_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_logs" ADD CONSTRAINT "meal_logs_meal_plan_id_fkey" FOREIGN KEY ("meal_plan_id") REFERENCES "meal_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_logs" ADD CONSTRAINT "meal_logs_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_logs" ADD CONSTRAINT "meal_logs_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_recognition_logs" ADD CONSTRAINT "food_recognition_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
