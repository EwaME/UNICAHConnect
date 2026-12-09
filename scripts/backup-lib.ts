import postgres from 'postgres';

export const SCHEMAS_RESPALDADOS = ['public', 'auth'] as const;
// En auth solo lo necesario para conservar cuentas e inicio de sesion.
const TABLAS_AUTH = ['users', 'identities'];

export type TablaRef = { schema: string; table: string };

export function conectar() {
  const url = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_MIGRATION_URL o DATABASE_URL en .env.local');
  return postgres(url, { prepare: false, max: 1, onnotice: () => {} });
}

export const q = (ident: string) => `"${ident.replaceAll('"', '""')}"`;
export const nombreCompleto = (t: TablaRef) => `${q(t.schema)}.${q(t.table)}`;

export async function listarTablas(sql: postgres.Sql): Promise<TablaRef[]> {
  const rows = await sql<{ table_schema: string; table_name: string }[]>`
    select table_schema, table_name from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema = 'public'
    order by table_name`;
  const publicas = rows.map((r) => ({ schema: r.table_schema, table: r.table_name }));
  return [...publicas, ...TABLAS_AUTH.map((table) => ({ schema: 'auth', table }))];
}

/** Columnas escribibles (excluye las generadas, que Postgres calcula solo). */
export async function columnasEscribibles(sql: postgres.Sql, t: TablaRef): Promise<string[]> {
  const rows = await sql<{ column_name: string }[]>`
    select column_name from information_schema.columns
    where table_schema = ${t.schema} and table_name = ${t.table}
      and is_generated = 'NEVER' and generation_expression is null
    order by ordinal_position`;
  return rows.map((r) => r.column_name);
}

export function marcaDeTiempo(d = new Date()) {
  return d.toISOString().replaceAll(':', '-').replace(/\..+/, '');
}
