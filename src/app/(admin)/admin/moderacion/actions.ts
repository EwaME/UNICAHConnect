'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { notificar } from '@/lib/db/queries/notificaciones';
import {
  cerrarDenuncias,
  getDenunciaById,
  moderarRecurso,
  retirarObjeto,
} from '@/lib/db/queries/moderacion';
import { idSchema, motivoSchema } from '@/lib/validations/moderacion';
import type { TipoDenuncia } from '@/lib/db/schema';
import type { ActionResult } from '@/types';

const TABLA: Record<TipoDenuncia, string> = {
  publicacion: 'posts',
  comentario: 'comentarios_posts',
  recurso: 'resources',
  perfil: 'tutores',
  mensaje: 'mensajes_chat',
};

// Retirar contenido cambia lo que se ve en feed, recursos, tutorías y chats.
function revalidarTodo() {
  revalidatePath('/admin/moderacion');
  revalidatePath('/', 'layout');
}

function validar(id: unknown, motivo?: unknown) {
  if (!idSchema.safeParse(id).success) return { ok: false as const, error: 'Identificador no válido.' };
  if (motivo === undefined) return { ok: true as const, motivo: null };
  const parsed = motivoSchema.safeParse(motivo);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  return { ok: true as const, motivo: parsed.data };
}

async function denunciaPendiente(id: string) {
  const denuncia = await getDenunciaById(id);
  return denuncia?.estado === 'pendiente' ? denuncia : null;
}

export async function retirarContenidoAction(denunciaId: string, motivo: unknown): Promise<ActionResult> {
  const auth = await requirePermission('moderacion.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  const v = validar(denunciaId, motivo);
  if (!v.ok) return { success: false, error: v.error };

  const denuncia = await denunciaPendiente(denunciaId);
  if (!denuncia) return { success: false, error: 'La denuncia ya fue atendida.' };

  await retirarObjeto(denuncia.tipo, denuncia.objetoId);
  await cerrarDenuncias(denuncia.tipo, denuncia.objetoId, 'resuelta', v.motivo!, auth.userId);
  await logAudit(auth.userId, 'RETIRAR_CONTENIDO', TABLA[denuncia.tipo], denuncia.objetoId, {
    entidad: denuncia.resumen,
    antes: { visible: true },
    despues: { visible: false, motivo: v.motivo, denunciaId },
  });
  if (denuncia.autorId) {
    await notificar({
      usuarioId: denuncia.autorId,
      tipo: 'sistema',
      titulo: 'Un moderador retiró tu contenido',
      mensaje: `${denuncia.resumen} — Motivo: ${v.motivo}`,
    });
  }
  revalidarTodo();
  return { success: true, data: undefined };
}

export async function descartarDenunciaAction(denunciaId: string, motivo: unknown): Promise<ActionResult> {
  const auth = await requirePermission('moderacion.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  const v = validar(denunciaId, motivo);
  if (!v.ok) return { success: false, error: v.error };

  const denuncia = await denunciaPendiente(denunciaId);
  if (!denuncia) return { success: false, error: 'La denuncia ya fue atendida.' };

  await cerrarDenuncias(denuncia.tipo, denuncia.objetoId, 'descartada', v.motivo!, auth.userId);
  await logAudit(auth.userId, 'DESCARTAR_DENUNCIA', 'denuncias', denunciaId, {
    entidad: denuncia.resumen,
    antes: { estado: 'pendiente' },
    despues: { estado: 'descartada', motivo: v.motivo },
  });
  revalidatePath('/admin/moderacion');
  return { success: true, data: undefined };
}

export async function aprobarRecursoAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('moderacion.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  const v = validar(id);
  if (!v.ok) return { success: false, error: v.error };

  const recurso = await moderarRecurso(id, 'aprobado', null);
  if (!recurso) return { success: false, error: 'Recurso no encontrado.' };

  await logAudit(auth.userId, 'APROBAR_RECURSO', 'resources', id, {
    entidad: recurso.title,
    antes: { estadoModeracion: 'pendiente' },
    despues: { estadoModeracion: 'aprobado' },
  });
  await notificar({
    usuarioId: recurso.uploadedBy,
    tipo: 'sistema',
    titulo: 'Tu recurso fue aprobado',
    mensaje: recurso.title,
    url: `/recursos/${id}`,
  });
  revalidarTodo();
  return { success: true, data: undefined };
}

export async function rechazarRecursoAction(id: string, motivo: unknown): Promise<ActionResult> {
  const auth = await requirePermission('moderacion.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  const v = validar(id, motivo);
  if (!v.ok) return { success: false, error: v.error };

  const recurso = await moderarRecurso(id, 'rechazado', v.motivo);
  if (!recurso) return { success: false, error: 'Recurso no encontrado.' };

  await logAudit(auth.userId, 'RECHAZAR_RECURSO', 'resources', id, {
    entidad: recurso.title,
    antes: { estadoModeracion: 'pendiente' },
    despues: { estadoModeracion: 'rechazado', motivo: v.motivo },
  });
  await notificar({
    usuarioId: recurso.uploadedBy,
    tipo: 'sistema',
    titulo: 'Tu recurso fue rechazado',
    mensaje: `${recurso.title} — Motivo: ${v.motivo}`,
    url: `/recursos/${id}`,
  });
  revalidarTodo();
  return { success: true, data: undefined };
}
