-- CreateTable
CREATE TABLE "network_edges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "from_id" UUID NOT NULL,
    "to_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "network_edges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "network_edges_from_id_type_status_idx" ON "network_edges"("from_id", "type", "status");

-- CreateIndex
CREATE INDEX "network_edges_to_id_type_status_idx" ON "network_edges"("to_id", "type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "network_edges_from_id_to_id_type_key" ON "network_edges"("from_id", "to_id", "type");

-- AddForeignKey
ALTER TABLE "network_edges" ADD CONSTRAINT "network_edges_from_id_fkey" FOREIGN KEY ("from_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "network_edges" ADD CONSTRAINT "network_edges_to_id_fkey" FOREIGN KEY ("to_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
