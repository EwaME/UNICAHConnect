import { z } from 'zod';

export const POR_PAGINA = 10;

const paginaSchema = z.coerce.number().int().positive().max(100_000).catch(1);

/** Lee `?pagina=` de la URL; cualquier valor inválido cae en la primera página. */
export const leerPagina = (valor: unknown) => paginaSchema.parse(valor);

export const desplazamiento = (pagina: number) => (pagina - 1) * POR_PAGINA;
