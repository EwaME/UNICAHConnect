CREATE TABLE "denuncias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" text NOT NULL,
	"objeto_id" uuid NOT NULL,
	"autor_id" uuid,
	"resumen" text NOT NULL,
	"url" text,
	"denunciante_id" uuid NOT NULL,
	"motivo" text NOT NULL,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"resolucion" text,
	"revisada_por" uuid,
	"revisada_en" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mensajes_chat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"asignatura_id" uuid NOT NULL,
	"autor_id" uuid NOT NULL,
	"contenido" text NOT NULL,
	"borrado" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "perfiles" ADD COLUMN "normas_aceptadas_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "estado_moderacion" text DEFAULT 'pendiente' NOT NULL;--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "motivo_rechazo" text;--> statement-breakpoint
ALTER TABLE "denuncias" ADD CONSTRAINT "denuncias_autor_id_perfiles_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."perfiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "denuncias" ADD CONSTRAINT "denuncias_denunciante_id_perfiles_id_fk" FOREIGN KEY ("denunciante_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "denuncias" ADD CONSTRAINT "denuncias_revisada_por_perfiles_id_fk" FOREIGN KEY ("revisada_por") REFERENCES "public"."perfiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes_chat" ADD CONSTRAINT "mensajes_chat_asignatura_id_asignaturas_id_fk" FOREIGN KEY ("asignatura_id") REFERENCES "public"."asignaturas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes_chat" ADD CONSTRAINT "mensajes_chat_autor_id_perfiles_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."perfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "denuncias_estado_idx" ON "denuncias" USING btree ("estado","created_at");--> statement-breakpoint
CREATE INDEX "denuncias_objeto_idx" ON "denuncias" USING btree ("tipo","objeto_id");--> statement-breakpoint
CREATE INDEX "mensajes_chat_sala_idx" ON "mensajes_chat" USING btree ("asignatura_id","created_at");--> statement-breakpoint
CREATE INDEX "resources_estado_moderacion_idx" ON "resources" USING btree ("estado_moderacion");--> statement-breakpoint

-- Los recursos que ya existían quedan aprobados; solo los nuevos pasan por moderación (RF-11).
UPDATE public.resources SET estado_moderacion = 'aprobado';--> statement-breakpoint

-- Valores validos (columnas text, igual que tutorias).
ALTER TABLE public.resources ADD CONSTRAINT resources_estado_moderacion_check CHECK (estado_moderacion IN ('pendiente', 'aprobado', 'rechazado'));--> statement-breakpoint
ALTER TABLE public.denuncias ADD CONSTRAINT denuncias_tipo_check CHECK (tipo IN ('publicacion', 'comentario', 'recurso', 'perfil', 'mensaje'));--> statement-breakpoint
ALTER TABLE public.denuncias ADD CONSTRAINT denuncias_estado_check CHECK (estado IN ('pendiente', 'resuelta', 'descartada'));--> statement-breakpoint

-- Un usuario no puede denunciar dos veces lo mismo mientras siga pendiente.
CREATE UNIQUE INDEX denuncias_pendiente_unica_idx ON public.denuncias (denunciante_id, tipo, objeto_id) WHERE estado = 'pendiente';--> statement-breakpoint

-- RLS sin politicas: solo el servidor (rol postgres) accede, igual que el resto de tablas.
ALTER TABLE public.denuncias ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.denuncias FROM anon, authenticated;--> statement-breakpoint

-- Chat (RF-08): el navegador solo escucha INSERTs por Realtime para refrescar la sala;
-- escribir sigue pasando por el servidor. Realtime exige poder hacer SELECT de la fila.
ALTER TABLE public.mensajes_chat ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.mensajes_chat FROM anon, authenticated;--> statement-breakpoint
GRANT SELECT ON public.mensajes_chat TO authenticated;--> statement-breakpoint
CREATE POLICY "mensajes_chat_select_authenticated" ON public.mensajes_chat FOR SELECT TO authenticated USING (borrado = false);--> statement-breakpoint
ALTER PUBLICATION supabase_realtime ADD TABLE public.mensajes_chat;--> statement-breakpoint

-- Consejos y experiencias (RF-14 y RF-15).
INSERT INTO public.categorias_posts (nombre, slug, descripcion) VALUES
  ('Consejos', 'consejos', 'Recomendaciones de estudio y vida universitaria'),
  ('Experiencias', 'experiencias', 'Vivencias de estudiantes y graduados'),
  ('Primer ingreso', 'primer-ingreso', 'Dudas y guía para estudiantes de nuevo ingreso')
ON CONFLICT (slug) DO NOTHING;
