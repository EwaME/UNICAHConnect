/**
 * Detecta una violacion de UNIQUE de Postgres (23505). Drizzle envuelve el error del
 * driver en `cause`, por eso se revisan ambos niveles.
 */
export function isUniqueViolation(err: unknown): boolean {
  const codigo = (e: unknown) =>
    typeof e === 'object' && e !== null && 'code' in e ? (e as { code?: unknown }).code : undefined;
  if (codigo(err) === '23505') return true;
  const cause = typeof err === 'object' && err !== null ? (err as { cause?: unknown }).cause : undefined;
  return codigo(cause) === '23505';
}
