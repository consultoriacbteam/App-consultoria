ALTER TABLE "Plan" ADD CONSTRAINT "Plan_price_nonnegative" CHECK ("priceCents" >= 0);
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_duration_positive" CHECK ("durationMonths" > 0);
ALTER TABLE "AcquisitionChannel" ADD CONSTRAINT "Channel_target_range" CHECK ("targetPercent" BETWEEN 0 AND 100);
ALTER TABLE "CommercialTarget" ADD CONSTRAINT "Target_valid_range" CHECK ("minimum" >= 0 AND "maximum" >= "minimum" AND "periodDays" > 0);
ALTER TABLE "PipelineStage" ADD CONSTRAINT "Stage_position_nonnegative" CHECK ("position" >= 0);
ALTER TABLE "Business" ADD CONSTRAINT "Business_version_positive" CHECK ("version" > 0);
