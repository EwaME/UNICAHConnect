import { z } from 'zod';

export const eventoSchema = z
  .object({
    title: z.string().min(3, 'Mínimo 3 caracteres').max(200).trim(),
    description: z.string().max(2000).optional().or(z.literal('')),
    category: z.string().max(100).optional().or(z.literal('')),
    location: z.string().max(200).optional().or(z.literal('')),
    startAt: z.coerce.date(),
    endAt: z.coerce.date().optional(),
    capacity: z.coerce.number().int().positive().optional(),
    imageUrl: z.string().url().optional().or(z.literal('')),
    status: z.enum(['draft', 'published', 'cancelled']).default('published'),
  })
  .refine((data) => !data.endAt || data.endAt >= data.startAt, {
    message: 'La fecha de fin debe ser posterior a la fecha de inicio',
    path: ['endAt'],
  });

export type EventoInput = z.infer<typeof eventoSchema>;

export const EVENTO_CATEGORIAS = ['Académico', 'Social', 'Institucional', 'Taller', 'Deportivo'] as const;
