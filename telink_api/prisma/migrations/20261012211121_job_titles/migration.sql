-- CreateTable
CREATE TABLE "job_titles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source" TEXT NOT NULL DEFAULT 'esco',
    "code" TEXT,
    "preferred" TEXT NOT NULL,
    "altLabels" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "isco_group" TEXT,
    "search_text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_titles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_titles_preferred_idx" ON "job_titles"("preferred");
