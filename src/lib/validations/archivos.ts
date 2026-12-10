import { z } from 'zod';

const MB = 1024 * 1024;

/**
 * Reglas de cada destino de subida. Se usan en el cliente (aviso inmediato) y en el
 * servidor (validacion real). Los buckets repiten el limite y los tipos MIME como
 * tercera capa, ver migraciones 0001 y 0006.
 */
export const DESTINOS_SUBIDA = {
  recurso: {
    bucket: 'resource-files',
    maxBytes: 20 * MB,
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png',
    ],
    accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/jpeg,image/png',
    formatos: 'PDF, Word, PowerPoint, Excel o imagen (JPG/PNG)',
  },
  video: {
    bucket: 'resource-videos',
    maxBytes: 500 * MB,
    mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
    accept: 'video/mp4,video/webm,video/quicktime',
    formatos: 'video MP4, WebM o MOV',
  },
} as const;

export type DestinoSubida = keyof typeof DESTINOS_SUBIDA;

export const destinoSubidaSchema = z.enum(['recurso', 'video']);

export function destinoPorTipo(mimeType: string): DestinoSubida {
  return mimeType.startsWith('video/') ? 'video' : 'recurso';
}

const unDecimal = (n: number) => n.toFixed(1).replace(/\.0$/, '');

export function formatearTamano(bytes: number): string {
  if (bytes >= 1024 * MB) return `${unDecimal(bytes / (1024 * MB))} GB`;
  if (bytes >= MB) return `${unDecimal(bytes / MB)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function mensajeExcesoTamano(destino: DestinoSubida, bytes: number): string {
  const limite = formatearTamano(DESTINOS_SUBIDA[destino].maxBytes);
  const tipo = destino === 'video' ? 'El video' : 'El archivo';
  return `${tipo} pesa ${formatearTamano(bytes)} y excede el tamaño máximo permitido de ${limite}.`;
}

type ArchivoDeclarado = { type: string; size: number };

/** Devuelve el mensaje de error para el usuario, o null si el archivo es valido. */
export function validarArchivo(destino: DestinoSubida, archivo: ArchivoDeclarado): string | null {
  const reglas = DESTINOS_SUBIDA[destino];
  if (!(reglas.mimeTypes as readonly string[]).includes(archivo.type)) {
    return `Formato no soportado. Usa ${reglas.formatos}.`;
  }
  if (archivo.size <= 0) return 'El archivo está vacío.';
  if (archivo.size > reglas.maxBytes) return mensajeExcesoTamano(destino, archivo.size);
  return null;
}

export const solicitudSubidaSchema = z
  .object({
    destino: destinoSubidaSchema,
    nombre: z.string().trim().min(1, 'El archivo no tiene nombre').max(200),
    tipo: z.string().max(150),
    tamano: z.number().int().nonnegative(),
  })
  .superRefine((data, ctx) => {
    const error = validarArchivo(data.destino, { type: data.tipo, size: data.tamano });
    if (error) ctx.addIssue({ code: 'custom', message: error, path: ['tamano'] });
  });

export type SolicitudSubidaInput = z.infer<typeof solicitudSubidaSchema>;

/**
 * Supabase Storage rechaza keys con tildes/ñ/espacios ("Invalid key").
 * Normaliza el nombre original a un formato seguro antes de usarlo en el path.
 */
const DIACRITICS_REGEX = new RegExp('[' + String.fromCharCode(0x0300) + '-' + String.fromCharCode(0x036f) + ']', 'g');

export function sanitizeFileName(name: string): string {
  const sinAcentos = name.normalize('NFD').replace(DIACRITICS_REGEX, '');
  return sinAcentos.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120);
}
