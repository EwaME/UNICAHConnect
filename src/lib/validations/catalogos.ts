import { z } from 'zod';

const textoOpcional = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));

export const campusSchema = z.object({
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120),
  ciudad: textoOpcional(120),
});
export type CampusInput = z.infer<typeof campusSchema>;

export const carreraSchema = z.object({
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150),
  codigo: z
    .string()
    .trim()
    .max(20)
    .regex(/^[A-Za-z0-9-]*$/, 'Solo letras, números y guiones')
    .optional()
    .or(z.literal('')),
});
export type CarreraInput = z.infer<typeof carreraSchema>;

export const asignaturaSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, 'Mínimo 2 caracteres')
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/, 'Solo letras, números y guiones'),
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150),
  esComun: z.boolean(),
  carreraIds: z.array(z.string().uuid('Carrera no válida')).max(100),
}).superRefine((data, ctx) => {
  if (!data.esComun && data.carreraIds.length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['carreraIds'],
      message: 'Selecciona al menos una carrera o marca la asignatura como común.',
    });
  }
});
export type AsignaturaInput = z.infer<typeof asignaturaSchema>;

export const catalogoIdSchema = z.string().uuid('Identificador no válido');

/** Valor del selector de campus: un id de campus o "todos". */
export const CAMPUS_TODOS = 'todos';
export const seleccionCampusSchema = z.union([z.literal(CAMPUS_TODOS), z.string().uuid()]);
