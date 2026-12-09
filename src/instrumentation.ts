import type { Instrumentation } from 'next';

// La importacion va dentro del if para que el bundle edge no incluya el driver de Postgres.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { registrarError } = await import('./instrumentation-node');
    await registrarError(err, request, context);
  }
};
