ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_value_nonnegative" CHECK ("valueCents" >= 0);
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_version_positive" CHECK ("version" > 0);
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_loss_reason" CHECK (status <> 'LOST' OR length(trim("lossReason")) >= 2);
ALTER TABLE "CommercialTask" ADD CONSTRAINT "Task_title_nonempty" CHECK (length(trim(title)) >= 2);
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_value_nonnegative" CHECK ("valueCents" >= 0);

-- Deferred enforcement allows a transaction to complete one task and create its
-- successor atomically, but never commit an active opportunity without an action.
CREATE FUNCTION crm_check_next_action(target_id TEXT) RETURNS VOID AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Opportunity" WHERE id = target_id AND status = 'OPEN')
     AND NOT EXISTS (SELECT 1 FROM "CommercialTask" WHERE "opportunityId" = target_id AND status = 'PENDING') THEN
    RAISE EXCEPTION 'An open opportunity requires a pending next action' USING ERRCODE = '23514';
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION crm_opportunity_action_guard() RETURNS TRIGGER AS $$
BEGIN
  PERFORM crm_check_next_action(NEW.id);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION crm_task_action_guard() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN PERFORM crm_check_next_action(OLD."opportunityId"); END IF;
  IF TG_OP <> 'DELETE' THEN PERFORM crm_check_next_action(NEW."opportunityId"); END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER opportunity_requires_action AFTER INSERT OR UPDATE ON "Opportunity"
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION crm_opportunity_action_guard();
CREATE CONSTRAINT TRIGGER task_preserves_next_action AFTER INSERT OR UPDATE OR DELETE ON "CommercialTask"
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION crm_task_action_guard();
