import { z } from 'zod';

const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const MODALIDADES = ['presencial', 'virtual', 'ambas'] as const;

export const bloqueDisponibilidadSchema = z
  .object({
    diaSemana: z.coerce.number().int().min(1).max(7),
    horaInicio: z.string().regex(HORA_REGEX, 'Hora no válida'),
    horaFin: z.string().regex(HORA_REGEX, 'Hora no válida'),
  })
  .refine((b) => b.horaFin > b.horaInicio, {
    message: 'La hora de fin debe ser posterior a la de inicio',
    path: ['horaFin'],
  });

export const perfilTutorSchema = z.object({
  descripcion: z
    .string()
    .trim()
    .min(20, 'Cuéntales a los estudiantes cómo puedes ayudarles (mínimo 20 caracteres)')
    .max(1000),
  modalidad: z.enum(MODALIDADES),
  asignaturaIds: z
    .array(z.uuid('Asignatura no válida'))
    .min(1, 'Agrega al menos una asignatura')
    .max(10, 'Máximo 10 asignaturas')
    .refine((lista) => new Set(lista).size === lista.length, 'Hay asignaturas repetidas'),
  disponibilidad: z
    .array(bloqueDisponibilidadSchema)
    .min(1, 'Agrega al menos un horario')
    .max(21, 'Máximo 21 horarios'),
});
export type PerfilTutorInput = z.infer<typeof perfilTutorSchema>;

export const solicitudTutoriaSchema = z.object({
  tutorId: z.uuid('Tutor no válido'),
  asignaturaId: z.uuid('Elige una asignatura'),
  fechaPropuesta: z.coerce
    .date({ error: 'Elige fecha y hora' })
    .refine((d) => d.getTime() > Date.now(), 'La fecha debe ser futura'),
  lugar: z.string().trim().min(3, 'Indica dónde se reunirán').max(200),
  nota: z.string().trim().max(1000).optional().or(z.literal('')),
});
export type SolicitudTutoriaInput = z.infer<typeof solicitudTutoriaSchema>;

export const accionSolicitudSchema = z.object({
  solicitudId: z.uuid(),
  accion: z.enum(['aceptar', 'rechazar', 'completar', 'cancelar']),
  motivo: z.string().trim().max(500).optional().or(z.literal('')),
});

export const valoracionSchema = z.object({
  solicitudId: z.uuid(),
  puntuacion: z.coerce.number().int().min(1, 'Elige de 1 a 5 estrellas').max(5),
  comentario: z.string().trim().max(1000).optional().or(z.literal('')),
});
export type ValoracionInput = z.infer<typeof valoracionSchema>;

export const idSchema = z.uuid();
