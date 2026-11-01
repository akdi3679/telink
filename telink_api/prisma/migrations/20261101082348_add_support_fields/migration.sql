-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "support_needs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "support_offers" TEXT[] DEFAULT ARRAY[]::TEXT[];
