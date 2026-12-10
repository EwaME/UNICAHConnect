export const FORMATOS_RECURSO = {
  pdf: 'PDF',
  documento: 'Documento Word',
  presentacion: 'Presentación',
  hoja: 'Hoja de cálculo',
  imagen: 'Imagen',
  video: 'Video',
} as const;

export type FormatoRecurso = keyof typeof FORMATOS_RECURSO;

export function esFormatoRecurso(valor: unknown): valor is FormatoRecurso {
  return typeof valor === 'string' && Object.hasOwn(FORMATOS_RECURSO, valor);
}

/** Debe coincidir con el CASE que rellena `formato` en la migracion 0009. */
export function formatoPorMime(mime: string): FormatoRecurso | null {
  if (mime === 'application/pdf') return 'pdf';
  if (mime.includes('msword') || mime.includes('wordprocessingml')) return 'documento';
  if (mime.includes('powerpoint') || mime.includes('presentationml')) return 'presentacion';
  if (mime.includes('excel') || mime.includes('spreadsheetml')) return 'hoja';
  if (mime.startsWith('image/')) return 'imagen';
  if (mime.startsWith('video/')) return 'video';
  return null;
}
