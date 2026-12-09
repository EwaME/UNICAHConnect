import type { Instrumentation } from 'next';
import { db } from '@/lib/db';
import { erroresApp } from '@/lib/db/schema';

type Params = Parameters<Instrumentation.onRequestError>;

// Guarda en errores_app cada error no controlado del servidor. Nunca lanza ni guarda
// cabeceras ni query string (pueden traer tokens de sesion o de autenticacion).
export async function registrarError(err: Params[0], request: Params[1], context: Params[2]) {
  try {
    const error = err instanceof Error ? err : new Error(String(err));
    const digest =
      typeof err === 'object' && err !== null && 'digest' in err ? String(err.digest) : undefined;

    await db.insert(erroresApp).values({
      mensaje: error.message.slice(0, 500),
      digest,
      ruta: request.path.split('?')[0].slice(0, 300),
      metodo: request.method,
      origen: `${context.routeType}:${context.routePath}`.slice(0, 200),
      stack: error.stack?.slice(0, 4000),
    });
  } catch (loggingError) {
    console.error('onRequestError: no se pudo registrar el error', loggingError);
  }
}
