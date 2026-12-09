/**
 * Restaura un respaldo creado con `pnpm backup`.
 *
 *   pnpm restore:verify <carpeta>
 *     Prueba la restauracion SIN tocar datos reales: carga el respaldo en un schema temporal,
 *     compara cada tabla (filas y contenido) contra la base viva y borra el schema.
 *
 *   pnpm restore <carpeta> --sobrescribir
 *     Restaura sobre la base de DATABASE_MIGRATION_URL. Usar solo en una base nueva con las migraciones
 *     ya aplicadas (pnpm db:migrate). Vacia las tablas antes de cargar los datos. Los archivos de
 *     Storage se vuelven a subir a mano o con la carpeta storage/ del respaldo.
 */
import './load-env';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type postgres from 'postgres';
import { conectar, columnasEscribibles, listarTablas, nombreCompleto, q, type TablaRef } from './backup-lib';

type Manifiesto = { tablas: Record<string, { filas: number; sha256: string; archivo: string }> };

async function leerRespaldo(carpeta: string) {
  const manifiesto: Manifiesto = JSON.parse(await readFile(path.join(carpeta, 'manifest.json'), 'utf8'));
  const datos = new Map<string, string>();
  for (const [clave, info] of Object.entries(manifiesto.tablas)) {
    const contenido = await readFile(path.join(carpeta, info.archivo), 'utf8');
    const hash = createHash('sha256').update(contenido).digest('hex');
    if (hash !== info.sha256) throw new Error(`Archivo corrupto: ${info.archivo} (el hash no coincide)`);
    datos.set(clave, contenido);
  }
  return { manifiesto, datos };
}

async function cargar(sql: postgres.Sql, destino: TablaRef, origen: TablaRef, json: string) {
  const columnas = (await columnasEscribibles(sql, origen)).map(q).join(', ');
  await sql.unsafe(
    `insert into ${nombreCompleto(destino)} (${columnas})
     select ${columnas} from json_populate_recordset(null::${nombreCompleto(origen)}, ($1::text)::json)`,
    [json]
  );
}

async function huella(sql: postgres.Sql, t: TablaRef, columnas: string[]) {
  const lista = columnas.map(q).join(', ');
  const [fila] = await sql.unsafe<{ n: number; h: string }[]>(
    `select count(*)::int as n,
            coalesce(md5(string_agg(r, '|' order by r)), '') as h
     from (select row_to_json(x)::text as r from (select ${lista} from ${nombreCompleto(t)}) x) s`
  );
  return fila;
}

async function verificar(carpeta: string) {
  const { datos } = await leerRespaldo(carpeta);
  const sql = conectar();
  const temporal = `restore_test_${Date.now()}`;
  let fallos = 0;
  try {
    await sql.unsafe(`create schema ${q(temporal)}`);
    for (const t of await listarTablas(sql)) {
      const clave = `${t.schema}.${t.table}`;
      const json = datos.get(clave);
      if (json === undefined) {
        console.error(`FALLA ${clave}: no esta en el respaldo`);
        fallos++;
        continue;
      }
      const copia: TablaRef = { schema: temporal, table: `${t.schema}__${t.table}` };
      // Sin FKs ni triggers: solo se prueba que el contenido del respaldo se reconstruye fielmente.
      await sql.unsafe(`create table ${nombreCompleto(copia)} (like ${nombreCompleto(t)} including defaults)`);
      await cargar(sql, copia, t, json);

      const columnas = await columnasEscribibles(sql, t);
      const [vivo, restaurado] = [await huella(sql, t, columnas), await huella(sql, copia, columnas)];
      const igual = vivo.n === restaurado.n && vivo.h === restaurado.h;
      console.log(`${igual ? 'OK   ' : 'DIFIERE'} ${clave}: viva=${vivo.n} restaurada=${restaurado.n}`);
      if (!igual) fallos++;
    }
  } finally {
    await sql.unsafe(`drop schema if exists ${q(temporal)} cascade`);
    await sql.end();
  }
  if (fallos) throw new Error(`${fallos} tabla(s) no coinciden. Si hubo cambios despues del respaldo, es esperado.`);
  console.log('\nRestauracion verificada: todas las tablas coinciden con la base viva.');
}

async function sobrescribir(carpeta: string) {
  const { datos } = await leerRespaldo(carpeta);
  const sql = conectar();
  try {
    await sql.begin(async (tx) => {
      // Sin esto las FKs y triggers (ej. proteger_rol_perfil) bloquean la carga en bloque.
      await tx.unsafe(`set local session_replication_role = replica`);
      const tablas = await listarTablas(tx as unknown as postgres.Sql);
      for (const t of [...tablas].reverse()) await tx.unsafe(`truncate ${nombreCompleto(t)} cascade`);
      for (const t of tablas) {
        const json = datos.get(`${t.schema}.${t.table}`);
        if (json === undefined) throw new Error(`Falta ${t.schema}.${t.table} en el respaldo`);
        await cargar(tx as unknown as postgres.Sql, t, t, json);
        console.log(`  restaurada ${t.schema}.${t.table}`);
      }
    });
  } finally {
    await sql.end();
  }
  console.log('\nRestauracion completa.');
}

async function main() {
  const [modo, carpeta, bandera] = process.argv.slice(2);
  if (!carpeta) throw new Error('Uso: restore.ts <verify|apply> <carpeta> [--sobrescribir]');
  if (modo === 'verify') return verificar(carpeta);
  if (modo === 'apply') {
    if (bandera !== '--sobrescribir') throw new Error('Esto vacia las tablas actuales. Agrega --sobrescribir para confirmar.');
    return sobrescribir(carpeta);
  }
  throw new Error(`Modo desconocido: ${modo}`);
}

main().catch((err) => {
  console.error('Fallo:', err instanceof Error ? err.message : err);
  process.exit(1);
});
