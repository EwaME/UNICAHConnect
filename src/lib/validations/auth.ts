import { z } from 'zod';
import { DOMINIO_INSTITUCIONAL, esCorreoInstitucional } from '@/config/auth';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

export const loginSchema = z.object({
  email: z.string().email('Ingresa un correo válido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const registroSchema = z
  .object({
    nombres: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
    apellidos: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
    correoInstitucional: z
      .string()
      .email('Ingresa un correo válido')
      .refine(esCorreoInstitucional, `Usa tu correo institucional @${DOMINIO_INSTITUCIONAL}`),
    telefono: z.string().max(20).optional().or(z.literal('')),
    password: z
      .string()
      .regex(PASSWORD_REGEX, 'Mínimo 8 caracteres, una mayúscula y un número'),
    confirmPassword: z.string(),
    carrera: z.string().min(1, 'Selecciona una carrera'),
    añoAcademico: z.number().int().min(1).max(8, 'Año académico entre 1 y 8'),
    aceptaTerminos: z.boolean().refine((v) => v, 'Debes aceptar los términos'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export const recuperarSchema = z.object({
  email: z.string().email('Ingresa un correo válido'),
});

export const actualizarPasswordSchema = z
  .object({
    password: z
      .string()
      .regex(PASSWORD_REGEX, 'Mínimo 8 caracteres, una mayúscula y un número'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegistroInput = z.infer<typeof registroSchema>;
export type RecuperarInput = z.infer<typeof recuperarSchema>;
export type ActualizarPasswordInput = z.infer<typeof actualizarPasswordSchema>;
