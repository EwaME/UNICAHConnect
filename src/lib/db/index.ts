import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

/**
 * En dev, Next.js re-evalua este modulo en cada cambio (HMR). Sin cachear en
 * globalThis, cada re-evaluacion crea un pool nuevo sin cerrar el anterior y
 * las conexiones se van acumulando hasta agotar el limite de Supabase.
 */
const globalForDb = globalThis as unknown as {
  clientes?: ReturnType<typeof crearClientes>;
};

function crearClientes() {
  const url = process.env.DATABASE_URL!;
  return {
    // El pooler de Supabase en modo transaccion no tolera consultas encoladas en una misma
    // conexion (pipelining): al pasar de 10 simultaneas se cuelgan o se cruzan sus parametros.
    // max_pipeline: 0 lo desactiva.
    // (la opcion existe en el driver pero no en sus tipos).
    consultas: postgres(url, { prepare: false, max_pipeline: 0 } as postgres.Options<Record<string, never>>),
    // postgres-js no admite transacciones con max_pipeline: 0, por eso van en un cliente aparte.
    transacciones: postgres(url, { prepare: false, max: 3 }),
  };
}

const clientes = globalForDb.clientes ?? crearClientes();
if (process.env.NODE_ENV !== 'production') globalForDb.clientes = clientes;

export const db = drizzle(clientes.consultas, { schema });

const dbTransacciones = drizzle(clientes.transacciones, { schema });
db.transaction = dbTransacciones.transaction.bind(dbTransacciones);
