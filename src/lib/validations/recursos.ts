import { z } from 'zod';
import { destinoSubidaSchema } from './archivos';
import { parsearEnlaceVideo } from '@/lib/helpers/enlace-video';

const idOpcional = (mensaje: string) => z.string().uuid(mensaje).optional().or(z.literal(''));

/** Campos que se pueden editar despues de crear el recurso. '' = sin valor. */
export const recursoDatosSchema = z.object({
  title: z.string().trim().min(3, 'Mínimo 3 caracteres').max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  categoryId: idOpcional('Selecciona una categoría'),
  // '' = todos los campus (RF-03).
  campusId: idOpcional('Campus no válido'),
  carreraId: idOpcional('Carrera no válida'),
  asignaturaId: idOpcional('Asignatura no válida'),
});
export type RecursoDatosInput = z.infer<typeof recursoDatosSchema>;

// RF-06: la declaracion se exige al publicar, no al editar.
const declaracionAutoria = z
  .boolean()
  .refine((v) => v, 'Debes aceptar la declaración de autoría para publicar.');

export const enlaceVideoSchema = z
  .string()
  .trim()
  .min(1, 'Pega el enlace del video')
  .max(500)
  .refine((v) => parsearEnlaceVideo(v) !== null, 'Usa un enlace https de YouTube o de Google Drive.');

/** Alta de un recurso cuyo archivo ya se subio a Storage con URL firmada. */
export const recursoArchivoSchema = recursoDatosSchema.extend({
  declaracionAutoria,
  destino: destinoSubidaSchema,
  path: z.string().min(1).max(400),
});

/** Alta de un video por enlace (RF-09/RF-13). */
export const recursoEnlaceSchema = recursoDatosSchema.extend({
  declaracionAutoria,
  enlaceUrl: enlaceVideoSchema,
});

/** Formulario del cliente: un solo esquema para los dos modos de publicacion. */
export const recursoFormSchema = recursoDatosSchema
  .extend({
    declaracionAutoria,
    modo: z.enum(['archivo', 'enlace']),
    enlaceUrl: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.modo !== 'enlace') return;
    const resultado = enlaceVideoSchema.safeParse(data.enlaceUrl ?? '');
    if (!resultado.success) {
      ctx.addIssue({ code: 'custom', path: ['enlaceUrl'], message: resultado.error.issues[0]?.message ?? 'Enlace no válido' });
    }
  });
export type RecursoFormInput = z.infer<typeof recursoFormSchema>;
