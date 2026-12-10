import { z } from 'zod';

export const TIPOS_DENUNCIA = ['publicacion', 'comentario', 'recurso', 'perfil', 'mensaje'] as const;

export const motivoSchema = z
  .string()
  .trim()
  .min(5, 'Escribe un motivo de al menos 5 caracteres.')
  .max(500, 'El motivo no puede pasar de 500 caracteres.');

export const denunciaSchema = z.object({
  tipo: z.enum(TIPOS_DENUNCIA),
  objetoId: z.string().uuid('Contenido no válido.'),
  motivo: motivoSchema,
});

export const idSchema = z.string().uuid();

export const mensajeChatSchema = z.object({
  asignaturaId: z.string().uuid('Sala no válida.'),
  contenido: z.string().trim().min(1, 'Escribe un mensaje.').max(1000, 'Máximo 1000 caracteres.'),
});

export type DenunciaInput = z.infer<typeof denunciaSchema>;
