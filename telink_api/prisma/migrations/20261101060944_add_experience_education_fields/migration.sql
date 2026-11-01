-- AlterTable
ALTER TABLE "user_education" ADD COLUMN     "country" TEXT,
ADD COLUMN     "currently_studying" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "display_order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "location" TEXT;

-- AlterTable
ALTER TABLE "user_experience" ADD COLUMN     "company_website" TEXT,
ADD COLUMN     "display_order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "hours_per_week" INTEGER;
