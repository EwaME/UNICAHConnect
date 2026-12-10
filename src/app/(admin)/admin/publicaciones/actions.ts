'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { notificar } from '@/lib/db/queries/notificaciones';
import { cambiarBorradoPost } from '@/lib/db/queries/posts';
import { idSchema, motivoSchema } from '@/lib/validations/moderacion';
import type { ActionResult } from '@/types';

function revalidar(id: string) {
  revalidatePath('/admin/publicaciones');
  revalidatePath('/feed');
  revalidatePath(`/feed/${id}`);
}

const etiqueta = (p: { titulo: string | null; contenido: string }) => p.titulo ?? p.contenido.slice(0, 80);

export async function retirarPublicacionAction(id: string, motivo: unknown): Promise<ActionResult> {
  const auth = await requirePermission('publicaciones.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!idSchema.safeParse(id).success) return { success: false, error: 'Publicación no válida.' };
  const parsed = motivoSchema.safeParse(motivo);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

  const post = await cambiarBorradoPost(id, true);
  if (!post) return { success: false, error: 'Publicación no encontrada.' };

  await logAudit(auth.userId, 'RETIRAR_PUBLICACION', 'posts', id, {
    entidad: etiqueta(post),
    antes: { borrado: false },
    despues: { borrado: true, motivo: parsed.data },
  });
  if (post.autorId !== auth.userId) {
    await notificar({
      usuarioId: post.autorId,
      tipo: 'sistema',
      titulo: 'Un moderador retiró tu publicación',
      mensaje: `${etiqueta(post)} — Motivo: ${parsed.data}`,
    });
  }
  revalidar(id);
  return { success: true, data: undefined };
}

export async function restaurarPublicacionAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('publicaciones.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!idSchema.safeParse(id).success) return { success: false, error: 'Publicación no válida.' };

  const post = await cambiarBorradoPost(id, false);
  if (!post) return { success: false, error: 'Publicación no encontrada.' };

  await logAudit(auth.userId, 'RESTAURAR_PUBLICACION', 'posts', id, {
    entidad: etiqueta(post),
    antes: { borrado: true },
    despues: { borrado: false },
  });
  revalidar(id);
  return { success: true, data: undefined };
}
