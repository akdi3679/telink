-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "availability_status" TEXT;

-- Data migration: employer role was retired (moved to legacy inactive).
-- Migrate existing employer users to employee so the roles UI still works.
UPDATE "user_roles" SET "role" = 'employee' WHERE "role" = 'employer';
