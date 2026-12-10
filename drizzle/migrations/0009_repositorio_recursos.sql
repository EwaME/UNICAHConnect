ALTER TABLE "asignaturas" DROP CONSTRAINT "asignaturas_carrera_id_carreras_id_fk";
--> statement-breakpoint
DROP INDEX "asignaturas_carrera_id_idx";--> statement-breakpoint
ALTER TABLE "resources" ALTER COLUMN "file_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "tipo" text DEFAULT 'archivo' NOT NULL;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "formato" text;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "file_path" text;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "enlace_url" text;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "enlace_proveedor" text;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "carrera_id" uuid;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "asignatura_id" uuid;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "declaracion_autoria" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "autoria_aceptada_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_carrera_id_carreras_id_fk" FOREIGN KEY ("carrera_id") REFERENCES "public"."carreras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_asignatura_id_asignaturas_id_fk" FOREIGN KEY ("asignatura_id") REFERENCES "public"."asignaturas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "resources_carrera_id_idx" ON "resources" USING btree ("carrera_id");--> statement-breakpoint
CREATE INDEX "resources_asignatura_id_idx" ON "resources" USING btree ("asignatura_id");--> statement-breakpoint
CREATE INDEX "resources_formato_idx" ON "resources" USING btree ("formato");--> statement-breakpoint
ALTER TABLE "asignaturas" DROP COLUMN "carrera_id";--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_tipo_contenido_check" CHECK (("resources"."tipo" = 'archivo' AND "resources"."file_url" IS NOT NULL) OR ("resources"."tipo" = 'enlace' AND "resources"."enlace_url" IS NOT NULL));--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Agregado a mano. Requiere 0008 aplicada antes (copia de asignaturas.carrera_id).
-- ---------------------------------------------------------------------------
ALTER TABLE public.resources ADD CONSTRAINT resources_tipo_valores_check
  CHECK (tipo IN ('archivo', 'enlace'));--> statement-breakpoint
ALTER TABLE public.resources ADD CONSTRAINT resources_enlace_proveedor_check
  CHECK (enlace_proveedor IS NULL OR enlace_proveedor IN ('youtube', 'drive'));--> statement-breakpoint
ALTER TABLE public.resources ADD CONSTRAINT resources_formato_valores_check
  CHECK (formato IS NULL OR formato IN ('pdf', 'documento', 'presentacion', 'hoja', 'imagen', 'video'));--> statement-breakpoint

-- Formato de los recursos existentes. Mismo criterio que formatoPorMime() en
-- src/lib/helpers/formato-recurso.ts.
UPDATE public.resources SET formato = CASE
  WHEN file_type = 'application/pdf' THEN 'pdf'
  WHEN file_type LIKE '%msword%' OR file_type LIKE '%wordprocessingml%' THEN 'documento'
  WHEN file_type LIKE '%powerpoint%' OR file_type LIKE '%presentationml%' THEN 'presentacion'
  WHEN file_type LIKE '%excel%' OR file_type LIKE '%spreadsheetml%' THEN 'hoja'
  WHEN file_type LIKE 'image/%' THEN 'imagen'
  WHEN file_type LIKE 'video/%' THEN 'video'
END
WHERE formato IS NULL;--> statement-breakpoint

-- Ruta en Storage de los archivos ya subidos (antes solo se guardaba la URL publica).
UPDATE public.resources
SET file_path = split_part(file_url, '/storage/v1/object/public/resource-files/', 2)
WHERE file_path IS NULL AND file_url LIKE '%/storage/v1/object/public/resource-files/%';
--> statement-breakpoint
UPDATE public.resources
SET file_path = split_part(file_url, '/storage/v1/object/public/resource-videos/', 2)
WHERE file_path IS NULL AND file_url LIKE '%/storage/v1/object/public/resource-videos/%';
