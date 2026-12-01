CREATE TABLE "action_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"action_code" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone NOT NULL,
	"in_stock_since_at_event" date NOT NULL,
	"days_in_stock_at_event" integer NOT NULL,
	"threshold_at_event" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activity_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_event_type" CHECK ("activity_event"."type" in ('login', 'dashboard_view'))
);
--> statement-breakpoint
CREATE TABLE "session" (
	"sid" text PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"timezone" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"login_identifier" text NOT NULL,
	"credential" text NOT NULL,
	"display_name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "user_login_identifier_unique" UNIQUE("login_identifier"),
	CONSTRAINT "user_id_store_id" UNIQUE("id","store_id")
);
--> statement-breakpoint
CREATE TABLE "baseline_snapshot" (
	"store_id" uuid PRIMARY KEY NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"threshold" integer NOT NULL,
	"aging_count" integer NOT NULL,
	"aging_value" numeric NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_exception" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"sync_run_id" uuid NOT NULL,
	"raw_row" jsonb NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "import_exception_reason" CHECK ("import_exception"."reason" in ('UNPARSEABLE_ROW', 'STORE_MISMATCH'))
);
--> statement-breakpoint
CREATE TABLE "sync_run" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"finished_at" timestamp with time zone NOT NULL,
	"rows_received" integer NOT NULL,
	"rows_stored" integer NOT NULL,
	"rows_excepted" integer NOT NULL,
	CONSTRAINT "sync_run_id_store_id" UNIQUE("id","store_id"),
	CONSTRAINT "sync_run_counts" CHECK ("sync_run"."rows_received" = "sync_run"."rows_stored" + "sync_run"."rows_excepted")
);
--> statement-breakpoint
CREATE TABLE "vehicle" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"vin" text,
	"vin_flag" text NOT NULL,
	"stock_number" text,
	"make" text,
	"model" text,
	"model_year" integer,
	"inventory_type" text,
	"source_status" text,
	"status" text,
	"in_stock_since" date,
	"list_price" numeric,
	"raw_row" jsonb NOT NULL,
	"dq_codes" text[] NOT NULL,
	CONSTRAINT "vehicle_id_store_id" UNIQUE("id","store_id"),
	CONSTRAINT "vehicle_vin_flag" CHECK ("vehicle"."vin_flag" in ('valid', 'missing', 'invalid', 'duplicate')),
	CONSTRAINT "vehicle_status" CHECK ("vehicle"."status" in ('in_stock', 'in_transit', 'sold')),
	CONSTRAINT "vehicle_inventory_type" CHECK ("vehicle"."inventory_type" in ('new', 'used', 'cpo', 'demo', 'wholesale'))
);
--> statement-breakpoint
ALTER TABLE "action_event" ADD CONSTRAINT "action_event_vehicle_same_store" FOREIGN KEY ("vehicle_id","store_id") REFERENCES "public"."vehicle"("id","store_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "action_event" ADD CONSTRAINT "action_event_user_same_store" FOREIGN KEY ("user_id","store_id") REFERENCES "public"."user"("id","store_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_event" ADD CONSTRAINT "activity_event_user_same_store" FOREIGN KEY ("user_id","store_id") REFERENCES "public"."user"("id","store_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baseline_snapshot" ADD CONSTRAINT "baseline_snapshot_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_exception" ADD CONSTRAINT "import_exception_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_exception" ADD CONSTRAINT "import_exception_run_same_store" FOREIGN KEY ("sync_run_id","store_id") REFERENCES "public"."sync_run"("id","store_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_run" ADD CONSTRAINT "sync_run_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle" ADD CONSTRAINT "vehicle_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "action_event_history" ON "action_event" USING btree ("store_id","vehicle_id","created_at","id");--> statement-breakpoint
CREATE INDEX "activity_event_store_created" ON "activity_event" USING btree ("store_id","created_at");--> statement-breakpoint
CREATE INDEX "session_expires_at" ON "session" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "import_exception_store" ON "import_exception" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "vehicle_store_status" ON "vehicle" USING btree ("store_id","status");