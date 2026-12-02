-- DropIndex
DROP INDEX "CommercialTarget_businessId_metric_key";

-- AlterTable
ALTER TABLE "CommercialTarget" ADD COLUMN     "channelId" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "endsOn" DATE,
ADD COLUMN     "supersedesId" TEXT,
ADD COLUMN     "title" TEXT;

-- CreateTable
CREATE TABLE "WeeklyReview" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "snapshot" JSONB NOT NULL,
    "notes" JSONB NOT NULL,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyReview_businessId_startsOn_key" ON "WeeklyReview"("businessId", "startsOn");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialTarget_supersedesId_key" ON "CommercialTarget"("supersedesId");

-- CreateIndex
CREATE INDEX "CommercialTarget_businessId_startsOn_endsOn_idx" ON "CommercialTarget"("businessId", "startsOn", "endsOn");

-- CreateIndex
CREATE INDEX "Contact_businessId_createdAt_idx" ON "Contact"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "Contract_contractedAt_planId_idx" ON "Contract"("contractedAt", "planId");

-- CreateIndex
CREATE INDEX "Contract_endsAt_canceledAt_idx" ON "Contract"("endsAt", "canceledAt");

-- CreateIndex
CREATE INDEX "Payment_receivedAt_kind_idx" ON "Payment"("receivedAt", "kind");

-- CreateIndex
CREATE INDEX "StageHistory_createdAt_toStageId_idx" ON "StageHistory"("createdAt", "toStageId");

-- AddForeignKey
ALTER TABLE "CommercialTarget" ADD CONSTRAINT "CommercialTarget_supersedesId_fkey" FOREIGN KEY ("supersedesId") REFERENCES "CommercialTarget"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReview" ADD CONSTRAINT "WeeklyReview_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve existing undated templates; dated goals require a valid complete period.
ALTER TABLE "CommercialTarget" ADD CONSTRAINT "target_range_valid" CHECK (minimum >= 0 AND maximum >= minimum AND "periodDays" > 0 AND (("startsOn" IS NULL AND "endsOn" IS NULL) OR ("startsOn" IS NOT NULL AND "endsOn" >= "startsOn")));
ALTER TABLE "WeeklyReview" ADD CONSTRAINT "review_period_valid" CHECK ("endsOn" = "startsOn" + 6);
-- Reviewed evidence and target versions are append-only.
CREATE FUNCTION preserve_intelligence_history() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'Intelligence history is immutable; create a new target revision'; END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER preserve_weekly_review BEFORE UPDATE OR DELETE ON "WeeklyReview" FOR EACH ROW EXECUTE FUNCTION preserve_intelligence_history();
CREATE TRIGGER preserve_target_version BEFORE UPDATE OR DELETE ON "CommercialTarget" FOR EACH ROW EXECUTE FUNCTION preserve_intelligence_history();
