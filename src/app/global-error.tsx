'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '4rem 1rem' }}>
        <h1>Algo salió mal</h1>
        <p>Ocurrió un error inesperado. Intenta de nuevo.</p>
        {error.digest && <p style={{ fontFamily: 'monospace', fontSize: 12 }}>Código: {error.digest}</p>}
        <button onClick={reset} style={{ padding: '0.5rem 1rem', marginTop: '1rem' }}>
          Reintentar
        </button>
      </body>
    </html>
  );
}
