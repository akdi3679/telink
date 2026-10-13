/*
  Warnings:

  - You are about to drop the column `altLabels` on the `job_titles` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "job_titles" DROP COLUMN "altLabels",
ADD COLUMN     "alt_labels" TEXT[] DEFAULT ARRAY[]::TEXT[];
