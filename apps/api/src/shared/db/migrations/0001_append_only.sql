-- The action and activity logs are append-only (constitution II, ADR-0003).
-- TRUNCATE fires no row trigger: it is left to the development reset (BR-22).
CREATE FUNCTION refuse_log_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER action_event_append_only BEFORE UPDATE OR DELETE ON "action_event"
  FOR EACH ROW EXECUTE FUNCTION refuse_log_change();
--> statement-breakpoint
CREATE TRIGGER activity_event_append_only BEFORE UPDATE OR DELETE ON "activity_event"
  FOR EACH ROW EXECUTE FUNCTION refuse_log_change();
