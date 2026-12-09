import { z } from 'zod';
import { esCorreoInstitucional } from '@/config/auth';

export const solicitudAccesoSchema = z.object({
  nombres: z.string().trim().min(2, 'Ingresa tus nombres').max(100),
  apellidos: z.string().trim().min(2, 'Ingresa tus apellidos').max(100),
  correo: z
    .string()
    .trim()
    .toLowerCase()
    .email('Correo no válido')
    .max(150)
    .refine((c) => !esCorreoInstitucional(c), 'Si tienes correo @unicah.edu, regístrate directamente'),
  telefono: z.string().trim().max(20).optional().or(z.literal('')),
  numeroCuenta: z.string().trim().max(20).optional().or(z.literal('')),
  carrera: z.string().trim().min(2, 'Indica tu carrera').max(150),
  anioEgreso: z.coerce
    .number()
    .int()
    .min(1990, 'Año no válido')
    .max(new Date().getFullYear(), 'Año no válido'),
  mensaje: z.string().trim().max(500).optional().or(z.literal('')),
  // Honeypot: un humano lo deja vacio.
  sitioWeb: z.string().max(0).optional().or(z.literal('')),
});
export type SolicitudAccesoInput = z.infer<typeof solicitudAccesoSchema>;

export const rechazoSolicitudSchema = z.object({
  motivo: z.string().trim().min(3, 'Indica el motivo').max(300),
});
