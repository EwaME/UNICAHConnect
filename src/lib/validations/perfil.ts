import { z } from 'zod';

export const editarPerfilSchema = z.object({
  nombres: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
  apellidos: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
  telefono: z.string().max(20).optional().or(z.literal('')),
  numeroCuenta: z.string().max(20).optional().or(z.literal('')),
  carrera: z.string().min(1, 'Selecciona una carrera'),
  añoAcademico: z.coerce.number().int().min(1).max(5),
  biografia: z.string().max(500, 'Máximo 500 caracteres').optional().or(z.literal('')),
});

export type EditarPerfilInput = z.infer<typeof editarPerfilSchema>;

export const CARRERAS_UNICAH = [
  'Ingeniería en Ciencias de la Computación',
  'Ingeniería Industrial',
  'Administración de Empresas',
  'Contabilidad',
  'Derecho',
  'Psicología',
  'Medicina',
  'Enfermería',
  'Arquitectura',
  'Comunicación Social',
] as const;
