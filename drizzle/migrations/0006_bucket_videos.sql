-- RF-13: bucket para videos de hasta 500 MB.
-- La subida se hace con URL firmada creada en el servidor (createSignedUploadUrl), que no
-- depende de politicas RLS de INSERT, por eso no se agrega ninguna para este bucket.
-- Sin politica de SELECT: se sirve por URL publica, pero no se puede listar el contenido.
--
-- OJO: Supabase aplica ademas un limite global por archivo (Storage -> Settings). En el plan
-- gratuito es de 50 MB como maximo; para aceptar 500 MB hace falta plan de pago y subir ese
-- limite global. Mientras tanto, dejar SUBIDA_VIDEOS_HABILITADA sin definir en el entorno.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('resource-videos', 'resource-videos', true, 524288000, ARRAY['video/mp4', 'video/webm', 'video/quicktime'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
