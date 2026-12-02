-- Serialize checks for the same opportunity, including direct concurrent task
-- updates, while allowing foreign-key readers of the opportunity row.
CREATE OR REPLACE FUNCTION crm_check_next_action(target_id TEXT) RETURNS VOID AS $$
BEGIN
  PERFORM id FROM "Opportunity" WHERE id = target_id FOR NO KEY UPDATE;
  IF EXISTS (SELECT 1 FROM "Opportunity" WHERE id = target_id AND status = 'OPEN')
     AND NOT EXISTS (SELECT 1 FROM "CommercialTask" WHERE "opportunityId" = target_id AND status = 'PENDING') THEN
    RAISE EXCEPTION 'An open opportunity requires a pending next action' USING ERRCODE = '23514';
  END IF;
END;
$$ LANGUAGE plpgsql;
