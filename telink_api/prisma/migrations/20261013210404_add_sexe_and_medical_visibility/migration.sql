-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "medical_visibility" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "sexe" TEXT;
