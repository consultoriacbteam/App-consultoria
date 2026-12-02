ALTER TABLE "Opportunity" DROP CONSTRAINT "Opportunity_loss_reason";
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_loss_reason"
CHECK (status <> 'LOST' OR ("lossReason" IS NOT NULL AND length(trim("lossReason")) >= 2));
