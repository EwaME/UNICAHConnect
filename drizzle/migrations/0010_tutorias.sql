CREATE TABLE "solicitudes_tutoria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"estudiante_id" uuid NOT NULL,
	"tutor_id" uuid NOT NULL,
	"asignatura_id" uuid NOT NULL,
	"fecha_propuesta" timestamp with time zone NOT NULL,
	"lugar" text NOT NULL,
	"nota" text,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"motivo" text,
	"respondida_en" timestamp with time zone,
	"completada_en" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tutor_asignaturas" (
	"tutor_id" uuid NOT NULL,
	"asignatura_id" uuid NOT NULL,
	CONSTRAINT "tutor_asignaturas_tutor_id_asignatura_id_pk" PRIMARY KEY("tutor_id","asignatura_id")
);
--> statement-breakpoint
CREATE TABLE "tutor_disponibilidad" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tutor_id" uuid NOT NULL,
	"dia_semana" smallint NOT NULL,
	"hora_inicio" time NOT NULL,
	"hora_fin" time NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tutores" (
	"id" uuid PRIMARY KEY NOT NULL,
	"descripcion" text NOT NULL,
	"modalidad" text DEFAULT 'ambas' NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "valoraciones_tutoria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitud_id" uuid NOT NULL,
	"tutor_id" uuid NOT NULL,
	"estudiante_id" uuid NOT NULL,
	"puntuacion" smallint NOT NULL,
	"comentario" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "valoraciones_tutoria_solicitud_id_unique" UNIQUE("solicitud_id")
);
--> statement-breakpoint
ALTER TABLE "solicitudes_tutoria" ADD CONSTRAINT "solicitudes_tutoria_estudiante_id_perfiles_id_fk" FOREIGN KEY ("estudiante_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_tutoria" ADD CONSTRAINT "solicitudes_tutoria_tutor_id_tutores_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."tutores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_tutoria" ADD CONSTRAINT "solicitudes_tutoria_asignatura_id_asignaturas_id_fk" FOREIGN KEY ("asignatura_id") REFERENCES "public"."asignaturas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_asignaturas" ADD CONSTRAINT "tutor_asignaturas_tutor_id_tutores_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."tutores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_asignaturas" ADD CONSTRAINT "tutor_asignaturas_asignatura_id_asignaturas_id_fk" FOREIGN KEY ("asignatura_id") REFERENCES "public"."asignaturas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_disponibilidad" ADD CONSTRAINT "tutor_disponibilidad_tutor_id_tutores_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."tutores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutores" ADD CONSTRAINT "tutores_id_perfiles_id_fk" FOREIGN KEY ("id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valoraciones_tutoria" ADD CONSTRAINT "valoraciones_tutoria_solicitud_id_solicitudes_tutoria_id_fk" FOREIGN KEY ("solicitud_id") REFERENCES "public"."solicitudes_tutoria"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valoraciones_tutoria" ADD CONSTRAINT "valoraciones_tutoria_tutor_id_tutores_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."tutores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valoraciones_tutoria" ADD CONSTRAINT "valoraciones_tutoria_estudiante_id_perfiles_id_fk" FOREIGN KEY ("estudiante_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "solicitudes_tutoria_tutor_idx" ON "solicitudes_tutoria" USING btree ("tutor_id","estado","created_at");--> statement-breakpoint
CREATE INDEX "solicitudes_tutoria_estudiante_idx" ON "solicitudes_tutoria" USING btree ("estudiante_id","estado","created_at");--> statement-breakpoint
CREATE INDEX "tutor_asignaturas_asignatura_idx" ON "tutor_asignaturas" USING btree ("asignatura_id");--> statement-breakpoint
CREATE INDEX "tutor_disponibilidad_tutor_idx" ON "tutor_disponibilidad" USING btree ("tutor_id","dia_semana");--> statement-breakpoint
CREATE INDEX "valoraciones_tutoria_tutor_idx" ON "valoraciones_tutoria" USING btree ("tutor_id","created_at");--> statement-breakpoint

-- Valores validos (las columnas son text para no atarse a un enum de Postgres).
ALTER TABLE public.tutores ADD CONSTRAINT tutores_modalidad_check CHECK (modalidad IN ('presencial', 'virtual', 'ambas'));--> statement-breakpoint
ALTER TABLE public.tutor_disponibilidad ADD CONSTRAINT tutor_disponibilidad_dia_check CHECK (dia_semana BETWEEN 1 AND 7);--> statement-breakpoint
ALTER TABLE public.tutor_disponibilidad ADD CONSTRAINT tutor_disponibilidad_horas_check CHECK (hora_fin > hora_inicio);--> statement-breakpoint
ALTER TABLE public.solicitudes_tutoria ADD CONSTRAINT solicitudes_tutoria_estado_check CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'completada', 'cancelada'));--> statement-breakpoint
ALTER TABLE public.solicitudes_tutoria ADD CONSTRAINT solicitudes_tutoria_no_a_si_mismo_check CHECK (estudiante_id <> tutor_id);--> statement-breakpoint
ALTER TABLE public.valoraciones_tutoria ADD CONSTRAINT valoraciones_tutoria_puntuacion_check CHECK (puntuacion BETWEEN 1 AND 5);--> statement-breakpoint

-- Una sola solicitud pendiente por estudiante y tutor.
CREATE UNIQUE INDEX solicitudes_tutoria_pendiente_unica_idx ON public.solicitudes_tutoria (estudiante_id, tutor_id) WHERE estado = 'pendiente';--> statement-breakpoint

-- Segunda capa (la app ya lo valida en src/lib/helpers/tutorias.ts): solo transiciones permitidas.
-- pendiente -> aceptada | rechazada | cancelada ; aceptada -> completada | cancelada
CREATE OR REPLACE FUNCTION public.validar_transicion_solicitud_tutoria() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.estado = OLD.estado THEN
    RETURN NEW;
  END IF;
  IF (OLD.estado = 'pendiente' AND NEW.estado IN ('aceptada', 'rechazada', 'cancelada'))
     OR (OLD.estado = 'aceptada' AND NEW.estado IN ('completada', 'cancelada')) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Transición de solicitud no permitida: % -> %', OLD.estado, NEW.estado;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS validar_transicion_solicitud_tutoria ON public.solicitudes_tutoria;--> statement-breakpoint
CREATE TRIGGER validar_transicion_solicitud_tutoria
  BEFORE UPDATE OF estado ON public.solicitudes_tutoria
  FOR EACH ROW EXECUTE FUNCTION public.validar_transicion_solicitud_tutoria();--> statement-breakpoint

-- Solo se valora una tutoria completada, y solo el estudiante de esa solicitud.
CREATE OR REPLACE FUNCTION public.validar_valoracion_tutoria() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.solicitudes_tutoria s
    WHERE s.id = NEW.solicitud_id
      AND s.estado = 'completada'
      AND s.estudiante_id = NEW.estudiante_id
      AND s.tutor_id = NEW.tutor_id
  ) THEN
    RAISE EXCEPTION 'Solo el estudiante puede valorar una tutoría completada';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS validar_valoracion_tutoria ON public.valoraciones_tutoria;--> statement-breakpoint
CREATE TRIGGER validar_valoracion_tutoria
  BEFORE INSERT OR UPDATE ON public.valoraciones_tutoria
  FOR EACH ROW EXECUTE FUNCTION public.validar_valoracion_tutoria();--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.validar_transicion_solicitud_tutoria() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.validar_valoracion_tutoria() FROM PUBLIC, anon, authenticated;--> statement-breakpoint

-- RLS sin politicas: solo el servidor (rol postgres) accede, igual que el resto de tablas.
ALTER TABLE public.tutores ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.tutor_asignaturas ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.tutor_disponibilidad ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.solicitudes_tutoria ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.valoraciones_tutoria ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.tutores, public.tutor_asignaturas, public.tutor_disponibilidad, public.solicitudes_tutoria, public.valoraciones_tutoria FROM anon, authenticated;
