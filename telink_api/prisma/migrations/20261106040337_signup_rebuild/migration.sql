-- AlterTable
ALTER TABLE "pending_signups" ADD COLUMN     "app_version" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "device_model" TEXT,
ADD COLUMN     "device_name" TEXT,
ADD COLUMN     "ip_at_start" TEXT,
ADD COLUMN     "os_name" TEXT,
ADD COLUMN     "os_version" TEXT,
ADD COLUMN     "user_agent_at_start" TEXT;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "profile_completed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "app_version" TEXT,
ADD COLUMN     "device_model" TEXT,
ADD COLUMN     "device_name" TEXT,
ADD COLUMN     "os_name" TEXT,
ADD COLUMN     "os_version" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "phone_verified" BOOLEAN NOT NULL DEFAULT false;
