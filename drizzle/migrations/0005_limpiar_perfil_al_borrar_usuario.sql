-- Al borrar un usuario de auth.users (p. ej. desde el panel de Supabase) no debe quedar su perfil huerfano.
-- Si el perfil tiene contenido que lo referencia sin cascada (ej. eventos creados), se conserva
-- suspendido en lugar de romper el borrado del usuario.
CREATE OR REPLACE FUNCTION public.limpiar_perfil_usuario_borrado() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.user_roles WHERE user_id = OLD.id;
  BEGIN
    DELETE FROM public.perfiles WHERE id = OLD.id;
  EXCEPTION WHEN foreign_key_violation THEN
    PERFORM set_config('app.sincronizando_rol', '1', true);
    UPDATE public.perfiles SET activo = false WHERE id = OLD.id;
    PERFORM set_config('app.sincronizando_rol', '', true);
  END;
  RETURN OLD;
END;
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS limpiar_perfil_usuario_borrado ON auth.users;--> statement-breakpoint
CREATE TRIGGER limpiar_perfil_usuario_borrado
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.limpiar_perfil_usuario_borrado();--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.limpiar_perfil_usuario_borrado() FROM PUBLIC, anon, authenticated;
