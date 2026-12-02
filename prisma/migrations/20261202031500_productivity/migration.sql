-- AlterTable
ALTER TABLE "CommercialTask" ADD COLUMN     "cadenceDay" INTEGER,
ADD COLUMN     "cadenceId" TEXT,
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "requestId" TEXT,
ADD COLUMN     "result" TEXT,
ADD COLUMN     "templateId" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "Cadence" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "includeDay14" BOOLEAN NOT NULL DEFAULT false,
    "stopReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "stoppedAt" TIMESTAMP(3),

    CONSTRAINT "Cadence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageTemplate" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "seedKey" TEXT,
    "archivedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessageTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineCheck" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoutineCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cadence_offerId_key" ON "Cadence"("offerId");

-- CreateIndex
CREATE INDEX "Cadence_opportunityId_status_idx" ON "Cadence"("opportunityId", "status");

-- CreateIndex
CREATE INDEX "MessageTemplate_businessId_category_archivedAt_idx" ON "MessageTemplate"("businessId", "category", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MessageTemplate_businessId_seedKey_key" ON "MessageTemplate"("businessId", "seedKey");

-- CreateIndex
CREATE UNIQUE INDEX "RoutineCheck_businessId_code_day_key" ON "RoutineCheck"("businessId", "code", "day");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialTask_requestId_key" ON "CommercialTask"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialTask_cadenceId_cadenceDay_key" ON "CommercialTask"("cadenceId", "cadenceDay");

-- AddForeignKey
ALTER TABLE "CommercialTask" ADD CONSTRAINT "CommercialTask_cadenceId_fkey" FOREIGN KEY ("cadenceId") REFERENCES "Cadence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialTask" ADD CONSTRAINT "CommercialTask_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "MessageTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cadence" ADD CONSTRAINT "Cadence_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cadence" ADD CONSTRAINT "Cadence_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageTemplate" ADD CONSTRAINT "MessageTemplate_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineCheck" ADD CONSTRAINT "RoutineCheck_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
