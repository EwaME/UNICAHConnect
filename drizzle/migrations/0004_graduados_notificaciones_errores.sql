CREATE TABLE "solicitudes_acceso" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombres" text NOT NULL,
	"apellidos" text NOT NULL,
	"correo" text NOT NULL,
	"telefono" text,
	"numero_cuenta" text,
	"carrera" text NOT NULL,
	"anio_egreso" integer NOT NULL,
	"mensaje" text,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"motivo_rechazo" text,
	"revisado_por" uuid,
	"revisado_en" timestamp with time zone,
	"usuario_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notificaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"titulo" text NOT NULL,
	"mensaje" text,
	"url" text,
	"leida" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "errores_app" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mensaje" text NOT NULL,
	"digest" text,
	"ruta" text,
	"metodo" text,
	"origen" text,
	"stack" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "egresado" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_usuario_id_perfiles_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "solicitudes_acceso_estado_idx" ON "solicitudes_acceso" USING btree ("estado","created_at");--> statement-breakpoint
CREATE INDEX "notificaciones_usuario_idx" ON "notificaciones" USING btree ("usuario_id","leida","created_at");--> statement-breakpoint
CREATE INDEX "errores_app_created_idx" ON "errores_app" USING btree ("created_at");--> statement-breakpoint

-- Una sola solicitud pendiente por correo y estados validos.
CREATE UNIQUE INDEX solicitudes_acceso_correo_pendiente_idx ON public.solicitudes_acceso (correo) WHERE estado = 'pendiente';--> statement-breakpoint
ALTER TABLE public.solicitudes_acceso ADD CONSTRAINT solicitudes_acceso_estado_check CHECK (estado IN ('pendiente', 'aprobada', 'rechazada'));--> statement-breakpoint
ALTER TABLE public.solicitudes_acceso ADD CONSTRAINT solicitudes_acceso_correo_check CHECK (correo = lower(correo));--> statement-breakpoint

-- RLS sin politicas: solo el servidor (rol postgres) accede, igual que el resto de tablas.
ALTER TABLE public.solicitudes_acceso ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.notificaciones ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.errores_app ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.solicitudes_acceso, public.notificaciones, public.errores_app FROM anon, authenticated;--> statement-breakpoint

-- Dominio: correo @unicah.edu, o correo de graduado con solicitud aprobada.
-- Mantener la regex sincronizada con DOMINIO_INSTITUCIONAL en src/config/auth.ts.
CREATE OR REPLACE FUNCTION public.validar_correo_institucional() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_correo text := lower(coalesce(NEW.email, ''));
BEGIN
  IF v_correo ~ '^[a-z0-9._%+-]+@unicah\.edu$' THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.solicitudes_acceso WHERE correo = v_correo AND estado = 'aprobada') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Solo se permiten correos institucionales @unicah.edu o solicitudes de graduado aprobadas';
END;
$$;--> statement-breakpoint

-- Perfil automatico: marca egresado solo si el correo viene de una solicitud aprobada (nunca desde metadatos).
CREATE OR REPLACE FUNCTION public.crear_perfil_nuevo_usuario() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  meta jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  anio_texto text := meta ->> 'año_academico';
  es_egresado boolean := lower(coalesce(NEW.email, '')) !~ '^[a-z0-9._%+-]+@unicah\.edu$'
    AND EXISTS (SELECT 1 FROM public.solicitudes_acceso WHERE correo = lower(NEW.email) AND estado = 'aprobada');
BEGIN
  INSERT INTO public.perfiles (id, nombres, apellidos, correo_institucional, telefono, carrera, "año_academico", egresado)
  VALUES (
    NEW.id,
    left(coalesce(nullif(trim(meta ->> 'nombres'), ''), split_part(NEW.email, '@', 1)), 100),
    left(coalesce(nullif(trim(meta ->> 'apellidos'), ''), 'UNICAH'), 100),
    lower(NEW.email),
    left(nullif(trim(meta ->> 'telefono'), ''), 20),
    left(nullif(trim(meta ->> 'carrera'), ''), 150),
    CASE WHEN anio_texto ~ '^[1-8]$' THEN anio_texto::integer END,
    es_egresado
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role_id)
  SELECT NEW.id, r.id FROM public.roles r WHERE r.nombre = 'Estudiante'
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.validar_correo_institucional() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.crear_perfil_nuevo_usuario() FROM PUBLIC, anon, authenticated;
