/*
  Warnings:

  - You are about to drop the `user_earnings` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "user_earnings" DROP CONSTRAINT "user_earnings_user_id_fkey";

-- AlterTable
ALTER TABLE "user_experience" ADD COLUMN     "currency" CHAR(3),
ADD COLUMN     "hourly_rate" DECIMAL(10,2);

-- DropTable
DROP TABLE "user_earnings";

-- CreateTable
CREATE TABLE "user_products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2),
    "currency" CHAR(3),
    "image_url" TEXT,
    "category" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_products_user_id_idx" ON "user_products"("user_id");

-- AddForeignKey
ALTER TABLE "user_products" ADD CONSTRAINT "user_products_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rename company label to clarify it covers both Company and Entreprise
UPDATE "role_catalog" SET "label" = 'Company / Entreprise' WHERE "key" = 'company';
