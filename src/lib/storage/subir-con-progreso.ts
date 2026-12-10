/**
 * Sube un archivo a una URL firmada de Supabase Storage informando el progreso.
 * Replica la peticion de `uploadToSignedUrl` de storage-js (PUT multipart) porque
 * fetch no expone el avance de la subida y con videos de hasta 500 MB hace falta.
 * Solo usa la clave publica (anon); el permiso lo da el token firmado.
 */
export type ResultadoSubida =
  | { ok: true }
  | { ok: false; motivo: 'tamano' | 'red' | 'cancelada' | 'servidor'; status: number };

export function subirConProgreso(
  signedUrl: string,
  archivo: File,
  onProgreso: (porcentaje: number) => void
): Promise<ResultadoSubida> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl);
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
    xhr.setRequestHeader('apikey', anonKey);
    xhr.setRequestHeader('Authorization', `Bearer ${anonKey}`);
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgreso(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve({ ok: true });
      // Storage responde 413, o 400 con statusCode "413" en el cuerpo, si el archivo supera
      // el limite del bucket o el limite global del proyecto.
      const porTamano = xhr.status === 413 || /"statusCode"\s*:\s*"413"|maximum allowed size/i.test(xhr.responseText);
      resolve({ ok: false, motivo: porTamano ? 'tamano' : 'servidor', status: xhr.status });
    };
    xhr.onerror = () => resolve({ ok: false, motivo: 'red', status: 0 });
    xhr.onabort = () => resolve({ ok: false, motivo: 'cancelada', status: 0 });

    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', archivo);
    xhr.send(body);
  });
}
