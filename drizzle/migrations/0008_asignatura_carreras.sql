CREATE TABLE "asignatura_carreras" (
	"asignatura_id" uuid NOT NULL,
	"carrera_id" uuid NOT NULL,
	CONSTRAINT "asignatura_carreras_asignatura_id_carrera_id_pk" PRIMARY KEY("asignatura_id","carrera_id")
);
--> statement-breakpoint
ALTER TABLE "asignaturas" ADD COLUMN "es_comun" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "asignatura_carreras" ADD CONSTRAINT "asignatura_carreras_asignatura_id_asignaturas_id_fk" FOREIGN KEY ("asignatura_id") REFERENCES "public"."asignaturas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asignatura_carreras" ADD CONSTRAINT "asignatura_carreras_carrera_id_carreras_id_fk" FOREIGN KEY ("carrera_id") REFERENCES "public"."carreras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "asignatura_carreras_carrera_id_idx" ON "asignatura_carreras" USING btree ("carrera_id");--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Agregado a mano. Migracion de datos de asignaturas.carrera_id (1:N) a la tabla
-- intermedia (N:M). carrera_id se elimina en la siguiente migracion (0009), una vez
-- copiados los datos.
-- ---------------------------------------------------------------------------
INSERT INTO public.asignatura_carreras (asignatura_id, carrera_id)
SELECT id, carrera_id FROM public.asignaturas WHERE carrera_id IS NOT NULL
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Antes, carrera_id NULL significaba "Común".
UPDATE public.asignaturas SET es_comun = true WHERE carrera_id IS NULL;--> statement-breakpoint

ALTER TABLE public.asignatura_carreras ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.asignatura_carreras FROM anon, authenticated;
