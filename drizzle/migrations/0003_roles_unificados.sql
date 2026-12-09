-- user_roles es la unica fuente de los roles. perfiles.rol queda como copia calculada
-- (la leen la UI y los filtros) y solo puede cambiar a traves de user_roles.
-- Si se agrega o renombra un rol, mantener sincronizado src/lib/rbac/roles.ts.

INSERT INTO public.roles (nombre, descripcion) VALUES
  ('Administrador', 'Acceso total al panel de administración'),
  ('Moderador', 'Modera publicaciones y recursos'),
  ('Docente', 'Docente del campus — acceso al portal'),
  ('Estudiante', 'Estudiante — acceso al portal')
ON CONFLICT (nombre) DO NOTHING;--> statement-breakpoint

-- Rol visible de un usuario: el de mayor privilegio que tenga.
CREATE OR REPLACE FUNCTION public.rol_plataforma_de(uid uuid) RETURNS text
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = uid AND r.nombre = 'Administrador') THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = uid AND r.nombre = 'Moderador') THEN 'moderador'
    WHEN EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = uid AND r.nombre = 'Docente') THEN 'docente'
    ELSE 'estudiante'
  END;
$$;--> statement-breakpoint

-- Cada cambio en user_roles recalcula perfiles.rol.
CREATE OR REPLACE FUNCTION public.sincronizar_rol_perfil() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
BEGIN
  PERFORM set_config('app.sincronizando_rol', '1', true);
  UPDATE perfiles SET rol = rol_plataforma_de(uid) WHERE id = uid;
  PERFORM set_config('app.sincronizando_rol', '', true);
  RETURN NULL;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS sincronizar_rol_perfil_ins_upd ON public.user_roles;--> statement-breakpoint
CREATE TRIGGER sincronizar_rol_perfil_ins_upd
  AFTER INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.sincronizar_rol_perfil();--> statement-breakpoint
DROP TRIGGER IF EXISTS sincronizar_rol_perfil_del ON public.user_roles;--> statement-breakpoint
CREATE TRIGGER sincronizar_rol_perfil_del
  AFTER DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.sincronizar_rol_perfil();--> statement-breakpoint

-- Nadie puede escribir perfiles.rol directamente: solo el trigger de arriba.
CREATE OR REPLACE FUNCTION public.proteger_rol_perfil() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.rol IS DISTINCT FROM OLD.rol AND coalesce(current_setting('app.sincronizando_rol', true), '') <> '1' THEN
    RAISE EXCEPTION 'perfiles.rol se calcula desde user_roles; cambia el rol en user_roles';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS proteger_rol_perfil ON public.perfiles;--> statement-breakpoint
CREATE TRIGGER proteger_rol_perfil
  BEFORE UPDATE OF rol ON public.perfiles
  FOR EACH ROW EXECUTE FUNCTION public.proteger_rol_perfil();--> statement-breakpoint

-- Todo usuario nuevo recibe el rol Estudiante.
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

  INSERT INTO public.user_roles (user_id, role_id)
  SELECT NEW.id, r.id FROM public.roles r WHERE r.nombre = 'Estudiante'
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.rol_plataforma_de(uuid) FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.sincronizar_rol_perfil() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.proteger_rol_perfil() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.crear_perfil_nuevo_usuario() FROM PUBLIC, anon, authenticated;--> statement-breakpoint

-- Usuarios existentes: los que no tienen ningun rol pasan a Estudiante, y se recalcula la copia.
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id FROM public.perfiles p CROSS JOIN public.roles r
WHERE r.nombre = 'Estudiante' AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id)
ON CONFLICT DO NOTHING;--> statement-breakpoint

DO $$
BEGIN
  PERFORM set_config('app.sincronizando_rol', '1', true);
  UPDATE public.perfiles SET rol = public.rol_plataforma_de(id);
  PERFORM set_config('app.sincronizando_rol', '', true);
END;
$$;
