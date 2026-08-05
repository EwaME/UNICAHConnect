import 'server-only';
import { createAdminClient } from './admin';

const BUCKET = 'publicaciones';
const MAX_BYTES = 10 * 1024 * 1024; // 10MB max
const TIPOS_PERMITIDOS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Sube una imagen al bucket publico `publicaciones` en Supabase Storage y devuelve su URL publica.
 */
export async function uploadGaleriaImagen(file: File): Promise<string> {
  const extension = TIPOS_PERMITIDOS[file.type] || 'png';

  if (file.size > MAX_BYTES) {
    throw new Error('La imagen supera el tamaño máximo de 10MB.');
  }

  const nombreArchivo = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const supabase = createAdminClient();

  const { error } = await supabase.storage.from(BUCKET).upload(nombreArchivo, file, {
    contentType: file.type || 'image/png',
    cacheControl: '3600',
    upsert: true,
  });

  if (error) {
    // If bucket 'publicaciones' fails, try 'galeria' fallback
    const fallback = await supabase.storage.from('galeria').upload(nombreArchivo, file, {
      contentType: file.type || 'image/png',
      cacheControl: '3600',
      upsert: true,
    });
    if (fallback.error) {
      throw new Error(`Error al subir imagen al bucket publicaciones: ${error.message}`);
    }
    const { data: fallbackData } = supabase.storage.from('galeria').getPublicUrl(nombreArchivo);
    return fallbackData.publicUrl;
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(nombreArchivo);
  return data.publicUrl;
}
