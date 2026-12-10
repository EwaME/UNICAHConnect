import 'server-only';
import { createAdminClient } from './admin';
import {
  DESTINOS_SUBIDA,
  sanitizeFileName,
  validarArchivo,
  type DestinoSubida,
} from '@/lib/validations/archivos';

type Resultado<T> = { ok: true; data: T } | { ok: false; error: string };

export type SubidaFirmada = { bucket: string; path: string; token: string; signedUrl: string };
export type ArchivoVerificado = { path: string; publicUrl: string; size: number; contentType: string };

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/**
 * Activada por defecto: solo `SUBIDA_VIDEOS_HABILITADA=false` la apaga. Requiere que el
 * limite global de archivo de Supabase (Storage -> Settings) sea de al menos 500 MB.
 */
export function subidaVideosHabilitada(): boolean {
  return process.env.SUBIDA_VIDEOS_HABILITADA !== 'false';
}

/**
 * El path lo decide el servidor, nunca el cliente: `userId/uuid-nombre`. El token
 * firmado solo permite escribir ese path, asi que el navegador sube directo a Storage
 * sin pasar el archivo por Vercel (limite de ~4.5 MB por peticion).
 */
export async function crearSubidaFirmada(
  userId: string,
  destino: DestinoSubida,
  nombreArchivo: string
): Promise<Resultado<SubidaFirmada>> {
  const { bucket } = DESTINOS_SUBIDA[destino];
  const path = `${userId}/${crypto.randomUUID()}-${sanitizeFileName(nombreArchivo)}`;

  const { data, error } = await createAdminClient().storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    console.error('crearSubidaFirmada: error de Storage', { bucket, error });
    return { ok: false, error: 'No se pudo preparar la subida. Intenta de nuevo.' };
  }
  return { ok: true, data: { bucket, path: data.path, token: data.token, signedUrl: data.signedUrl } };
}

export function esPathPropio(userId: string, path: string): boolean {
  return new RegExp(`^${userId}/${UUID}-[a-zA-Z0-9._-]+$`).test(path);
}

/**
 * Comprueba contra Storage (no contra lo que declara el cliente) que el archivo existe,
 * pertenece al usuario y cumple tipo y tamaño. Si no cumple, lo borra.
 */
export async function verificarArchivoSubido(
  userId: string,
  destino: DestinoSubida,
  path: string
): Promise<Resultado<ArchivoVerificado>> {
  if (!esPathPropio(userId, path)) return { ok: false, error: 'Ruta de archivo no válida.' };

  const { bucket } = DESTINOS_SUBIDA[destino];
  const storage = createAdminClient().storage.from(bucket);
  const { data: info, error } = await storage.info(path);
  if (error || !info) return { ok: false, error: 'No se encontró el archivo subido. Vuelve a subirlo.' };

  const size = info.size ?? 0;
  const contentType = info.contentType ?? '';
  const invalido = validarArchivo(destino, { type: contentType, size });
  if (invalido) {
    await eliminarArchivoSubido(destino, path);
    return { ok: false, error: invalido };
  }

  const { data } = storage.getPublicUrl(path);
  return { ok: true, data: { path, publicUrl: data.publicUrl, size, contentType } };
}

export async function eliminarArchivoSubido(destino: DestinoSubida, path: string): Promise<void> {
  const { error } = await createAdminClient().storage.from(DESTINOS_SUBIDA[destino].bucket).remove([path]);
  if (error) console.error('eliminarArchivoSubido: no se pudo borrar', { path, error });
}
