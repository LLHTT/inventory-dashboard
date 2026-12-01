ALTER TABLE "action_event" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
CREATE UNIQUE INDEX "action_event_user_key" ON "action_event" USING btree ("user_id","idempotency_key");