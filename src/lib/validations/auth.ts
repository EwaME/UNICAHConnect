import { z } from 'zod';

const CORREO_REGEX = /^[a-zA-Z0-9._%+-]+@unicah\.edu\.hn$/i;

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

export const loginSchema = z.object({
  email: z
    .string()
    .email('Ingresa un correo válido')
    .regex(CORREO_REGEX, 'Solo se permiten correos @unicah.edu.hn'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const registroSchema = z
  .object({
    nombres: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
    apellidos: z.string().min(2, 'Mínimo 2 caracteres').max(100).trim(),
    correoInstitucional: z
      .string()
      .email('Ingresa un correo válido')
      .regex(CORREO_REGEX, 'Solo se permiten correos @unicah.edu.hn'),
    password: z
      .string()
      .regex(
        PASSWORD_REGEX,
        'Mínimo 8 caracteres, una mayúscula y un número'
      ),
    confirmPassword: z.string(),
    carrera: z.string().min(1, 'Selecciona una carrera'),
    añoAcademico: z.coerce
      .number()
      .int()
      .min(1)
      .max(5, 'Año académico entre 1 y 5'),
    aceptaTerminos: z.boolean().refine((v) => v, 'Debes aceptar los términos'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export const recuperarSchema = z.object({
  email: z
    .string()
    .email('Ingresa un correo válido')
    .regex(CORREO_REGEX, 'Solo se permiten correos @unicah.edu.hn'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegistroInput = z.infer<typeof registroSchema>;
export type RecuperarInput = z.infer<typeof recuperarSchema>;
