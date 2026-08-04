'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePermission } from '@/lib/rbac/require-permission';
import { actualizarPerfil } from '@/lib/db/queries/perfiles';
import { editarPerfilSchema } from '@/lib/validations/perfil';
import { logAudit } from '@/lib/audit/log-audit';
import type { ActionResult } from '@/types';

export async function actualizarPerfilAction(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: 'No autenticado' };

  const raw = {
    nombres: formData.get('nombres'),
    apellidos: formData.get('apellidos'),
    telefono: formData.get('telefono'),
    numeroCuenta: formData.get('numeroCuenta'),
    carrera: formData.get('carrera'),
    añoAcademico: formData.get('añoAcademico'),
    biografia: formData.get('biografia'),
  };

  const parsed = editarPerfilSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message ?? 'Datos inválidos' };
  }

  const perfil = await actualizarPerfil(user.id, {
    nombres: parsed.data.nombres,
    apellidos: parsed.data.apellidos,
    telefono: parsed.data.telefono || null,
    numeroCuenta: parsed.data.numeroCuenta || null,
    carrera: parsed.data.carrera,
    añoAcademico: parsed.data.añoAcademico,
    biografia: parsed.data.biografia || null,
  });

  await logAudit(user.id, 'EDITAR_PERFIL', 'perfiles', user.id, {
    entidad: 'Perfil',
    despues: { nombres: perfil.nombres, apellidos: perfil.apellidos },
  });

  revalidatePath('/perfil');
  revalidatePath('/dashboard');

  return { success: true, data: undefined };
}

export async function actualizarAvatarAction(
  formData: FormData
): Promise<ActionResult<{ avatarUrl: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: 'No autenticado' };

  const file = formData.get('avatar') as File | null;
  if (!file || file.size === 0) return { success: false, error: 'Selecciona una imagen' };

  if (file.size > 2 * 1024 * 1024) {
    return { success: false, error: 'La imagen no puede superar 2 MB' };
  }

  const extension = file.name.split('.').pop();
  const path = `avatares/${user.id}.${extension}`;

  const adminClient = createAdminClient();
  const { error: uploadError } = await adminClient.storage
    .from('avatares')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) {
    return { success: false, error: 'Error al subir la imagen' };
  }

  const { data: publicData } = adminClient.storage.from('avatares').getPublicUrl(path);
  const avatarUrl = `${publicData.publicUrl}?t=${Date.now()}`;

  await actualizarPerfil(user.id, { avatarUrl });

  await logAudit(user.id, 'CAMBIAR_AVATAR', 'perfiles', user.id, {
    entidad: 'Perfil',
    despues: { avatarUrl },
  });

  revalidatePath('/perfil');
  revalidatePath('/dashboard');

  return { success: true, data: { avatarUrl } };
}
