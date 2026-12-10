export type ProveedorVideo = 'youtube' | 'drive';

export type EnlaceVideo = {
  proveedor: ProveedorVideo;
  /** URL normalizada que se guarda en la base. */
  url: string;
  /** URL para el iframe de vista previa. */
  embedUrl: string;
};

export const PROVEEDOR_LABEL: Record<ProveedorVideo, string> = {
  youtube: 'YouTube',
  drive: 'Google Drive',
};

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const DRIVE_ID = /^[A-Za-z0-9_-]{10,}$/;
const HOSTS_YOUTUBE = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

function youtubeId(url: URL): string | null {
  if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0] || null;
  if (url.pathname === '/watch') return url.searchParams.get('v');
  const [, tipo, id] = url.pathname.split('/');
  return ['shorts', 'embed', 'live'].includes(tipo) ? id ?? null : null;
}

function driveId(url: URL): string | null {
  const enRuta = url.pathname.match(/^\/file\/d\/([^/]+)/);
  if (enRuta) return enRuta[1];
  return url.pathname === '/open' ? url.searchParams.get('id') : null;
}

/**
 * Solo acepta videos de YouTube y archivos de Google Drive (RF-09/RF-13). Cualquier
 * otro host devuelve null: el iframe nunca carga un dominio arbitrario.
 */
export function parsearEnlaceVideo(entrada: string): EnlaceVideo | null {
  let url: URL;
  try {
    url = new URL(entrada.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;

  if (HOSTS_YOUTUBE.has(url.hostname)) {
    const id = youtubeId(url);
    if (!id || !YOUTUBE_ID.test(id)) return null;
    return {
      proveedor: 'youtube',
      url: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }

  if (url.hostname === 'drive.google.com') {
    const id = driveId(url);
    if (!id || !DRIVE_ID.test(id)) return null;
    return {
      proveedor: 'drive',
      url: `https://drive.google.com/file/d/${id}/view`,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
    };
  }

  return null;
}
