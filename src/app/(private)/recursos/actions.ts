'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePermission } from '@/lib/rbac/require-permission';
import {
  createResource,
  updateResource,
  desactivarRecurso,
  getResourceById,
  incrementDownloadCount as incrementDownloadCountQuery,
} from '@/lib/db/queries/resources';
import { recursoSchema, validarArchivoRecurso, sanitizeFileName } from '@/lib/validations/recursos';
import { logAudit } from '@/lib/audit/log-audit';
import type { ActionResult } from '@/types';

export async function subirRecursoAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = recursoSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
    subject: formData.get('subject'),
    categoryId: formData.get('categoryId'),
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const file = formData.get('file') as File | null;
  if (!file || file.size === 0) return { success: false, error: 'Selecciona un archivo' };

  const fileError = validarArchivoRecurso(file);
  if (fileError) return { success: false, error: fileError };

  const path = `${user.id}/${crypto.randomUUID()}-${sanitizeFileName(file.name)}`;
  const adminClient = createAdminClient();
  const { error: uploadError } = await adminClient.storage
    .from('resource-files')
    .upload(path, file, { contentType: file.type });

  if (uploadError) return { success: false, error: 'Error al subir el archivo' };

  const { data: publicData } = adminClient.storage.from('resource-files').getPublicUrl(path);

  const recurso = await createResource({
    title: parsed.data.title,
    description: parsed.data.description || null,
    subject: parsed.data.subject || null,
    categoryId: parsed.data.categoryId || null,
    fileUrl: publicData.publicUrl,
    fileType: file.type,
    fileSize: file.size,
    uploadedBy: user.id,
  });

  await logAudit(user.id, 'SUBIR_RECURSO', 'resources', recurso.id, {
    entidad: recurso.title,
    despues: { title: recurso.title, fileType: recurso.fileType },
  });

  revalidatePath('/recursos');
  return { success: true, data: { id: recurso.id } };
}

async function assertPuedeModificar(recursoId: string, userId: string, slugAdmin: string) {
  const recurso = await getResourceById(recursoId);
  if (!recurso) return { ok: false as const, error: 'Recurso no encontrado' };

  if (recurso.uploadedBy === userId) return { ok: true as const, recurso };

  const auth = await requirePermission(slugAdmin);
  if (!auth.ok) return { ok: false as const, error: 'No tienes permiso para modificar este recurso' };

  return { ok: true as const, recurso };
}

export async function editarRecursoAction(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const check = await assertPuedeModificar(id, user.id, 'recursos.edit');
  if (!check.ok) return { success: false, error: check.error };

  const parsed = recursoSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
    subject: formData.get('subject'),
    categoryId: formData.get('categoryId'),
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  await updateResource(id, {
    title: parsed.data.title,
    description: parsed.data.description || null,
    subject: parsed.data.subject || null,
    categoryId: parsed.data.categoryId || null,
  });

  await logAudit(user.id, 'EDITAR_RECURSO', 'resources', id, {
    entidad: parsed.data.title,
    antes: { title: check.recurso.title },
    despues: { title: parsed.data.title },
  });

  revalidatePath('/recursos');
  revalidatePath(`/recursos/${id}`);
  return { success: true, data: undefined };
}

export async function desactivarRecursoAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const check = await assertPuedeModificar(id, user.id, 'recursos.deactivate');
  if (!check.ok) return { success: false, error: check.error };

  await desactivarRecurso(id);

  await logAudit(user.id, 'DESACTIVAR_RECURSO', 'resources', id, {
    entidad: check.recurso.title,
    antes: { activo: true },
    despues: { activo: false },
  });

  revalidatePath('/recursos');
  revalidatePath(`/recursos/${id}`);
  return { success: true, data: undefined };
}

export async function incrementarDescargaAction(id: string): Promise<ActionResult<{ url: string }>> {
  const recurso = await getResourceById(id);
  if (!recurso || !recurso.activo) return { success: false, error: 'Recurso no disponible' };

  await incrementDownloadCountQuery(id);
  return { success: true, data: { url: recurso.fileUrl } };
}
