import { z } from 'zod';

export const MIN_BUSQUEDA = 2;

export const busquedaSchema = z.string().trim().min(MIN_BUSQUEDA).max(100);
