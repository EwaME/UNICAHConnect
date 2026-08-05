CREATE TYPE "public"."event_registration_status" AS ENUM('confirmed', 'cancelled', 'waitlisted');--> statement-breakpoint
CREATE TYPE "public"."event_status" AS ENUM('draft', 'published', 'cancelled');--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"registered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "event_registration_status" DEFAULT 'confirmed' NOT NULL,
	CONSTRAINT "event_registrations_event_id_user_id_unique" UNIQUE("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text,
	"location" text,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone,
	"capacity" integer,
	"image_url" text,
	"created_by" uuid NOT NULL,
	"status" "event_status" DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resource_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resource_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "resource_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"subject" text,
	"category_id" uuid,
	"file_url" text NOT NULL,
	"file_type" text,
	"file_size" bigint,
	"uploaded_by" uuid NOT NULL,
	"downloads_count" integer DEFAULT 0 NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_user_id_perfiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_perfiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."perfiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_category_id_resource_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."resource_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_uploaded_by_perfiles_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."perfiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_registrations_event_id_idx" ON "event_registrations" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_registrations_user_id_idx" ON "event_registrations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "events_start_at_idx" ON "events" USING btree ("start_at");--> statement-breakpoint
CREATE INDEX "events_status_idx" ON "events" USING btree ("status");--> statement-breakpoint
CREATE INDEX "resources_category_id_idx" ON "resources" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "resources_uploaded_by_idx" ON "resources" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "resources_is_featured_idx" ON "resources" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "resources_search_idx" ON "resources" USING gin (to_tsvector('spanish', coalesce("title", '') || ' ' || coalesce("description", '')));--> statement-breakpoint
CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "events_set_updated_at" BEFORE UPDATE ON "events" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();--> statement-breakpoint
CREATE TRIGGER "resources_set_updated_at" BEFORE UPDATE ON "resources" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();--> statement-breakpoint
CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM "public"."perfiles" WHERE "id" = auth.uid() AND "rol" = 'admin'
  );
$$;--> statement-breakpoint
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "event_registrations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "resource_categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "resources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "events_select_published_or_own" ON "events" FOR SELECT USING (
  "status" = 'published' OR "created_by" = auth.uid() OR "public"."is_admin"()
);--> statement-breakpoint
CREATE POLICY "events_insert_own" ON "events" FOR INSERT WITH CHECK (
  "created_by" = auth.uid()
);--> statement-breakpoint
CREATE POLICY "events_update_own_or_admin" ON "events" FOR UPDATE USING (
  "created_by" = auth.uid() OR "public"."is_admin"()
) WITH CHECK (
  "created_by" = auth.uid() OR "public"."is_admin"()
);--> statement-breakpoint
CREATE POLICY "event_registrations_select_own_or_organizer" ON "event_registrations" FOR SELECT USING (
  "user_id" = auth.uid()
  OR "public"."is_admin"()
  OR EXISTS (SELECT 1 FROM "events" WHERE "events"."id" = "event_registrations"."event_id" AND "events"."created_by" = auth.uid())
);--> statement-breakpoint
CREATE POLICY "event_registrations_insert_own" ON "event_registrations" FOR INSERT WITH CHECK (
  "user_id" = auth.uid()
);--> statement-breakpoint
CREATE POLICY "event_registrations_delete_own" ON "event_registrations" FOR DELETE USING (
  "user_id" = auth.uid()
);--> statement-breakpoint
CREATE POLICY "resource_categories_select_all" ON "resource_categories" FOR SELECT USING (true);--> statement-breakpoint
CREATE POLICY "resources_select_active_or_own" ON "resources" FOR SELECT USING (
  "activo" = true OR "uploaded_by" = auth.uid() OR "public"."is_admin"()
);--> statement-breakpoint
CREATE POLICY "resources_insert_own" ON "resources" FOR INSERT WITH CHECK (
  "uploaded_by" = auth.uid()
);--> statement-breakpoint
CREATE POLICY "resources_update_own_or_admin" ON "resources" FOR UPDATE USING (
  "uploaded_by" = auth.uid() OR "public"."is_admin"()
) WITH CHECK (
  "uploaded_by" = auth.uid() OR "public"."is_admin"()
);--> statement-breakpoint
INSERT INTO "resource_categories" ("name", "slug") VALUES
  ('Apuntes', 'apuntes'),
  ('Guías de estudio', 'guias-de-estudio'),
  ('Exámenes pasados', 'examenes-pasados'),
  ('Presentaciones', 'presentaciones'),
  ('Trabajos y proyectos', 'trabajos-y-proyectos'),
  ('Otros', 'otros')
ON CONFLICT ("name") DO NOTHING;