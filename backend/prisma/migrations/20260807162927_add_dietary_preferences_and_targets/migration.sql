-- CreateEnum
CREATE TYPE "DietType" AS ENUM ('omnivore', 'vegetarian', 'vegan', 'keto', 'paleo', 'low_carb');

-- DropIndex
DROP INDEX "refresh_tokens_token_hash_key";

-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "revoked_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "dietary_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "diet_type" "DietType" NOT NULL,
    "allergies" TEXT[],
    "restrictions" TEXT[],
    "meals_per_day" INTEGER NOT NULL DEFAULT 3,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dietary_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_targets" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "bmr" INTEGER NOT NULL,
    "tdee" INTEGER NOT NULL,
    "target_calories" INTEGER NOT NULL,
    "target_protein_g" INTEGER NOT NULL,
    "target_carbs_g" INTEGER NOT NULL,
    "target_fat_g" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_targets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dietary_preferences_user_id_key" ON "dietary_preferences"("user_id");

-- CreateIndex
CREATE INDEX "dietary_preferences_user_id_idx" ON "dietary_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_targets_user_id_key" ON "user_targets"("user_id");

-- CreateIndex
CREATE INDEX "user_targets_user_id_idx" ON "user_targets"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_token_hash_idx" ON "refresh_tokens"("token_hash");

-- AddForeignKey
ALTER TABLE "dietary_preferences" ADD CONSTRAINT "dietary_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_targets" ADD CONSTRAINT "user_targets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
