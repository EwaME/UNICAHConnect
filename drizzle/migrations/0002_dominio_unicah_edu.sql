-- El dominio institucional correcto es @unicah.edu (sin .hn).
-- Mantener sincronizado con DOMINIO_INSTITUCIONAL en src/config/auth.ts.
CREATE OR REPLACE FUNCTION public.validar_correo_institucional() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) !~ '^[a-z0-9._%+-]+@unicah\.edu$' THEN
    RAISE EXCEPTION 'Solo se permiten correos institucionales @unicah.edu';
  END IF;
  RETURN NEW;
END;
$$;
