/**
 * Respaldo logico: tablas de public + auth.users/auth.identities (JSON) y archivos de Storage.
 * Uso: pnpm backup            -> backups/<fecha>/
 * Contiene hashes de contrasenas: guardar la carpeta cifrada y fuera del repositorio (esta en .gitignore).
 */
import './load-env';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { conectar, listarTablas, nombreCompleto, marcaDeTiempo } from './backup-lib';

type Manifiesto = {
  creado: string;
  tablas: Record<string, { filas: number; sha256: string; archivo: string }>;
  storage: Record<string, number>;
};

async function respaldarStorage(destino: string, manifiesto: Manifiesto) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn('Storage omitido: faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
    return;
  }
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw error;

  for (const bucket of buckets) {
    let total = 0;
    const pendientes: string[] = [''];
    while (pendientes.length) {
      const prefijo = pendientes.pop()!;
      for (let offset = 0; ; offset += 100) {
        const { data, error: listError } = await supabase.storage
          .from(bucket.name)
          .list(prefijo, { limit: 100, offset });
        if (listError) throw listError;
        if (!data?.length) break;
        for (const item of data) {
          const ruta = prefijo ? `${prefijo}/${item.name}` : item.name;
          if (item.id === null) {
            pendientes.push(ruta); // carpeta
            continue;
          }
          const { data: blob, error: dlError } = await supabase.storage.from(bucket.name).download(ruta);
          if (dlError || !blob) {
            console.error(`  No se pudo descargar ${bucket.name}/${ruta}:`, dlError?.message);
            continue;
          }
          const archivo = path.join(destino, 'storage', bucket.name, ...ruta.split('/'));
          await mkdir(path.dirname(archivo), { recursive: true });
          await writeFile(archivo, Buffer.from(await blob.arrayBuffer()));
          total++;
        }
        if (data.length < 100) break;
      }
    }
    manifiesto.storage[bucket.name] = total;
    console.log(`  storage/${bucket.name}: ${total} archivos`);
  }
}

async function main() {
  const destino = path.join('backups', marcaDeTiempo());
  await mkdir(path.join(destino, 'db'), { recursive: true });
  const manifiesto: Manifiesto = { creado: new Date().toISOString(), tablas: {}, storage: {} };

  const sql = conectar();
  try {
    for (const t of await listarTablas(sql)) {
      const clave = `${t.schema}.${t.table}`;
      const [{ datos }] = await sql.unsafe<{ datos: unknown[] }[]>(
        `select coalesce(json_agg(t), '[]'::json) as datos from ${nombreCompleto(t)} t`
      );
      const contenido = JSON.stringify(datos);
      const archivo = path.join('db', `${clave}.json`);
      await writeFile(path.join(destino, archivo), contenido);
      manifiesto.tablas[clave] = {
        filas: datos.length,
        sha256: createHash('sha256').update(contenido).digest('hex'),
        archivo,
      };
      console.log(`  ${clave}: ${datos.length} filas`);
    }
  } finally {
    await sql.end();
  }

  await respaldarStorage(destino, manifiesto);
  await writeFile(path.join(destino, 'manifest.json'), JSON.stringify(manifiesto, null, 2));
  console.log(`\nRespaldo listo en ${destino}`);
}

main().catch((err) => {
  console.error('Fallo el respaldo:', err instanceof Error ? err.message : err);
  process.exit(1);
});
