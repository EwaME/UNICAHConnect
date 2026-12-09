-- Seguridad base: dominio institucional, perfil automatico, RLS, storage y datos semilla.
-- Modelo de acceso: la app lee y escribe SOLO por el servidor (Drizzle con rol postgres, que
-- ignora RLS). Por eso las tablas quedan con RLS activo y SIN politicas: la anon key y los
-- usuarios autenticados no pueden leer ni escribir nada via la API REST de Supabase.
-- Si un modulo futuro necesita acceso desde el navegador (ej. Realtime), agregar GRANT y una
-- politica explicita para esa tabla.

-- ---------------------------------------------------------------------------
-- 1. Dominio institucional (demo: solo se valida el formato del correo).
--    Para cambiar el dominio, editar la regex aqui y DOMINIO_INSTITUCIONAL en src/config/auth.ts.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validar_correo_institucional() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) !~ '^[a-z0-9._%+-]+@unicah\.edu\.hn$' THEN
    RAISE EXCEPTION 'Solo se permiten correos institucionales @unicah.edu.hn';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS validar_correo_institucional ON auth.users;--> statement-breakpoint
CREATE TRIGGER validar_correo_institucional
  BEFORE INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.validar_correo_institucional();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 2. Perfil automatico al registrarse. Nunca se toma el rol desde los metadatos del usuario.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.crear_perfil_nuevo_usuario() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  meta jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  anio_texto text := meta ->> 'año_academico';
BEGIN
  INSERT INTO public.perfiles (id, nombres, apellidos, correo_institucional, telefono, carrera, "año_academico")
  VALUES (
    NEW.id,
    left(coalesce(nullif(trim(meta ->> 'nombres'), ''), split_part(NEW.email, '@', 1)), 100),
    left(coalesce(nullif(trim(meta ->> 'apellidos'), ''), 'UNICAH'), 100),
    lower(NEW.email),
    left(nullif(trim(meta ->> 'telefono'), ''), 20),
    left(nullif(trim(meta ->> 'carrera'), ''), 150),
    CASE WHEN anio_texto ~ '^[1-8]$' THEN anio_texto::integer END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS crear_perfil_nuevo_usuario ON auth.users;--> statement-breakpoint
CREATE TRIGGER crear_perfil_nuevo_usuario
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.crear_perfil_nuevo_usuario();--> statement-breakpoint

-- Las funciones de trigger no deben poder llamarse como RPC desde la API.
REVOKE EXECUTE ON FUNCTION public.validar_correo_institucional() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.crear_perfil_nuevo_usuario() FROM PUBLIC, anon, authenticated;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 3. updated_at automatico
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;--> statement-breakpoint

CREATE TRIGGER perfiles_set_updated_at BEFORE UPDATE ON public.perfiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER resources_set_updated_at BEFORE UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER posts_set_updated_at BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint
CREATE TRIGGER comentarios_posts_set_updated_at BEFORE UPDATE ON public.comentarios_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 4. Indices que Drizzle no expresa
-- ---------------------------------------------------------------------------
CREATE INDEX resources_search_idx ON public.resources USING gin (to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(description, '')));--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 5. RLS activo en todas las tablas, sin politicas, y sin privilegios para anon/authenticated
-- ---------------------------------------------------------------------------
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.auditorias ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.categorias_posts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.comentarios_posts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.likes_posts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 6. Storage. Buckets publicos de lectura (se sirven por URL); sin politica de SELECT
--    para que no se pueda listar su contenido.
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('avatares', 'avatares', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('publicaciones', 'publicaciones', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('event-images', 'event-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('resource-files', 'resource-files', true, 20971520, ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png'
  ])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;--> statement-breakpoint

-- El formulario de publicaciones sube la imagen desde el navegador. Solo se permite crear
-- (sin UPDATE ni DELETE, asi nadie puede sobrescribir archivos ajenos).
CREATE POLICY "publicaciones_insert_authenticated" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'publicaciones');--> statement-breakpoint

-- Subidas hechas con la sesion del usuario: solo dentro de su propia carpeta.
CREATE POLICY "resource_files_insert_own_folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resource-files' AND (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
CREATE POLICY "resource_files_delete_own_folder" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'resource-files' AND (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
CREATE POLICY "event_images_insert_own_folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-images' AND (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
CREATE POLICY "event_images_delete_own_folder" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-images' AND (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 7. Datos semilla
-- ---------------------------------------------------------------------------
INSERT INTO public.resource_categories (name, slug) VALUES
  ('Apuntes', 'apuntes'),
  ('Guías de estudio', 'guias-de-estudio'),
  ('Exámenes pasados', 'examenes-pasados'),
  ('Presentaciones', 'presentaciones'),
  ('Trabajos y proyectos', 'trabajos-y-proyectos'),
  ('Otros', 'otros')
ON CONFLICT (name) DO NOTHING;--> statement-breakpoint

INSERT INTO public.categorias_posts (nombre, slug, descripcion) VALUES
  ('Anuncios Generales', 'anuncios-generales', 'Información general para todo el campus'),
  ('Dudas Académicas', 'dudas-academicas', 'Consultas sobre asignaturas y trámites'),
  ('Proyectos y Tareas', 'proyectos-tareas', 'Colaboración y grupos de trabajo'),
  ('Eventos', 'eventos', 'Actividades, conferencias y talleres'),
  ('Recursos', 'recursos', 'Material didáctico y guías de estudio')
ON CONFLICT (slug) DO NOTHING;
