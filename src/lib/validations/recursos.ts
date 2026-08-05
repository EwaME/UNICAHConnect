import { z } from 'zod';

export const recursoSchema = z.object({
  title: z.string().min(3, 'Mínimo 3 caracteres').max(200).trim(),
  description: z.string().max(2000).optional().or(z.literal('')),
  subject: z.string().max(150).optional().or(z.literal('')),
  categoryId: z.string().uuid('Selecciona una categoría').optional().or(z.literal('')),
});

export type RecursoInput = z.infer<typeof recursoSchema>;

const MAX_RESOURCE_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_RESOURCE_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
];

export function validarArchivoRecurso(file: File): string | null {
  if (!ALLOWED_RESOURCE_MIME_TYPES.includes(file.type)) {
    return 'Formato no soportado. Usa PDF, Word, PowerPoint, Excel o imagen (JPG/PNG).';
  }
  if (file.size > MAX_RESOURCE_FILE_BYTES) {
    return 'El archivo supera el tamaño máximo de 20MB.';
  }
  return null;
}
