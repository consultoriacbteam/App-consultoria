-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "renewalDays" INTEGER NOT NULL DEFAULT 7;

-- AlterTable
ALTER TABLE "CommercialEvent" ADD COLUMN     "category" TEXT,
ADD COLUMN     "outcome" TEXT,
ADD COLUMN     "response" TEXT;

-- AlterTable
ALTER TABLE "CommercialTask" ADD COLUMN     "contractId" TEXT,
ADD COLUMN     "lifecycleCode" TEXT,
ADD COLUMN     "notes" TEXT;

-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "Client" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "durationMonths" INTEGER NOT NULL,
    "valueCents" INTEGER NOT NULL,
    "contractedAt" TIMESTAMP(3) NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "originName" TEXT NOT NULL,
    "notes" TEXT,
    "canceledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "previousId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "contractId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "method" TEXT NOT NULL,
    "notes" TEXT,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Client_contactId_key" ON "Client"("contactId");

-- CreateIndex
CREATE INDEX "Client_businessId_createdAt_idx" ON "Client"("businessId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_previousId_key" ON "Contract"("previousId");

-- CreateIndex
CREATE INDEX "Contract_clientId_endsAt_idx" ON "Contract"("clientId", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_requestId_key" ON "Sale"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_opportunityId_key" ON "Sale"("opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_contractId_key" ON "Sale"("contractId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_requestId_key" ON "Payment"("requestId");

-- CreateIndex
CREATE INDEX "Payment_contractId_receivedAt_idx" ON "Payment"("contractId", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialTask_contractId_lifecycleCode_key" ON "CommercialTask"("contractId", "lifecycleCode");

-- AddForeignKey
ALTER TABLE "CommercialTask" ADD CONSTRAINT "CommercialTask_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_previousId_fkey" FOREIGN KEY ("previousId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_values_valid" CHECK ("valueCents" >= 0 AND "durationMonths" > 0 AND "endsAt" >= "startsAt");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_values_valid" CHECK ("amountCents" > 0 AND kind IN ('RECEIPT', 'REFUND'));
ALTER TABLE "Business" ADD CONSTRAINT "Business_renewal_days_valid" CHECK ("renewalDays" BETWEEN 0 AND 180);
ALTER TABLE "CommercialTask" ADD CONSTRAINT "Task_lifecycle_valid" CHECK (("contractId" IS NULL AND "lifecycleCode" IS NULL) OR ("contractId" IS NOT NULL AND "lifecycleCode" IS NOT NULL AND kind IN ('ONBOARDING', 'RENEWAL')));
