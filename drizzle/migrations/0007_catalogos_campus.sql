CREATE TABLE "asignaturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" text NOT NULL,
	"nombre" text NOT NULL,
	"carrera_id" uuid,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "asignaturas_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "campus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"ciudad" text,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campus_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "carreras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"codigo" text,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "carreras_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "carreras_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "campus_id" uuid;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "campus_id" uuid;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "campus_id" uuid;--> statement-breakpoint
ALTER TABLE "asignaturas" ADD CONSTRAINT "asignaturas_carrera_id_carreras_id_fk" FOREIGN KEY ("carrera_id") REFERENCES "public"."carreras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "asignaturas_carrera_id_idx" ON "asignaturas" USING btree ("carrera_id");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_campus_id_campus_id_fk" FOREIGN KEY ("campus_id") REFERENCES "public"."campus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_campus_id_campus_id_fk" FOREIGN KEY ("campus_id") REFERENCES "public"."campus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_campus_id_campus_id_fk" FOREIGN KEY ("campus_id") REFERENCES "public"."campus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "events_campus_id_idx" ON "events" USING btree ("campus_id");--> statement-breakpoint
CREATE INDEX "resources_campus_id_idx" ON "resources" USING btree ("campus_id");--> statement-breakpoint
CREATE INDEX "posts_campus_id_idx" ON "posts" USING btree ("campus_id");--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Agregado a mano (no lo genera drizzle-kit). Mismo criterio que 0001 y 0004.
-- ---------------------------------------------------------------------------
CREATE TRIGGER campus_set_updated_at BEFORE UPDATE ON public.campus FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER carreras_set_updated_at BEFORE UPDATE ON public.carreras FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER asignaturas_set_updated_at BEFORE UPDATE ON public.asignaturas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint

-- La app accede con Drizzle (rol de la base), no con la API REST: RLS activo y sin
-- privilegios para anon/authenticated, igual que el resto de tablas.
ALTER TABLE public.campus ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.carreras ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.asignaturas ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.campus, public.carreras, public.asignaturas FROM anon, authenticated;--> statement-breakpoint

-- Semilla: solo el campus que ya usa perfiles.campus por defecto. El resto se agrega desde /admin/campus.
INSERT INTO public.campus (nombre) VALUES ('Dios Espíritu Santo')
ON CONFLICT (nombre) DO NOTHING;
