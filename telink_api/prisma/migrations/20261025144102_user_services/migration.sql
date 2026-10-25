-- CreateTable
CREATE TABLE "user_services" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "time_from" TEXT,
    "time_to" TEXT,
    "limitations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_free" BOOLEAN NOT NULL DEFAULT false,
    "price" DECIMAL(10,2),
    "currency" CHAR(3),
    "service_type" TEXT NOT NULL DEFAULT 'other',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_services_user_id_idx" ON "user_services"("user_id");

-- AddForeignKey
ALTER TABLE "user_services" ADD CONSTRAINT "user_services_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
