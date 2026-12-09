'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePermission } from '@/lib/rbac/require-permission';
import {
  createEvent,
  updateEvent,
  cancelarEvento,
  getEventById,
  getRegistrationsForEvent,
  countEventRegistrations,
  getEventRegistration,
  registerToEvent,
  cancelRegistration as cancelRegistrationQuery,
} from '@/lib/db/queries/events';
import { eventoSchema } from '@/lib/validations/eventos';
import { logAudit } from '@/lib/audit/log-audit';
import { notificar } from '@/lib/db/queries/notificaciones';
import type { ActionResult } from '@/types';

function parseEventoForm(formData: FormData) {
  return eventoSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
    category: formData.get('category'),
    location: formData.get('location'),
    startAt: formData.get('startAt'),
    endAt: formData.get('endAt') || undefined,
    capacity: formData.get('capacity') || undefined,
    imageUrl: formData.get('imageUrl'),
    status: formData.get('status') || 'published',
  });
}

export async function crearEventoAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const auth = await requirePermission('eventos.create');
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = parseEventoForm(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const evento = await createEvent({
    title: parsed.data.title,
    description: parsed.data.description || null,
    category: parsed.data.category || null,
    location: parsed.data.location || null,
    startAt: parsed.data.startAt,
    endAt: parsed.data.endAt ?? null,
    capacity: parsed.data.capacity ?? null,
    imageUrl: parsed.data.imageUrl || null,
    status: parsed.data.status,
    createdBy: auth.userId,
  });

  await logAudit(auth.userId, 'CREAR_EVENTO', 'events', evento.id, {
    entidad: evento.title,
    despues: { title: evento.title, startAt: evento.startAt, status: evento.status },
  });

  revalidatePath('/eventos');
  return { success: true, data: { id: evento.id } };
}

export async function editarEventoAction(id: string, formData: FormData): Promise<ActionResult> {
  const auth = await requirePermission('eventos.edit');
  if (!auth.ok) return { success: false, error: auth.error };

  const existente = await getEventById(id);
  if (!existente) return { success: false, error: 'Evento no encontrado' };

  const parsed = parseEventoForm(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const evento = await updateEvent(id, {
    title: parsed.data.title,
    description: parsed.data.description || null,
    category: parsed.data.category || null,
    location: parsed.data.location || null,
    startAt: parsed.data.startAt,
    endAt: parsed.data.endAt ?? null,
    capacity: parsed.data.capacity ?? null,
    imageUrl: parsed.data.imageUrl || null,
    status: parsed.data.status,
  });

  await logAudit(auth.userId, 'EDITAR_EVENTO', 'events', id, {
    entidad: evento?.title,
    antes: { title: existente.title, startAt: existente.startAt, status: existente.status },
    despues: { title: evento?.title, startAt: evento?.startAt, status: evento?.status },
  });

  revalidatePath('/eventos');
  revalidatePath(`/eventos/${id}`);
  return { success: true, data: undefined };
}

export async function cancelarEventoAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('eventos.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };

  const existente = await getEventById(id);
  if (!existente) return { success: false, error: 'Evento no encontrado' };

  await cancelarEvento(id);

  const inscritos = await getRegistrationsForEvent(id);
  await notificar(
    inscritos
      .filter((r) => r.status === 'confirmed' && r.userId !== auth.userId)
      .map((r) => ({
        usuarioId: r.userId,
        tipo: 'evento' as const,
        titulo: 'Un evento al que te inscribiste fue cancelado',
        mensaje: existente.title,
        url: `/eventos/${id}`,
      }))
  );

  await logAudit(auth.userId, 'CANCELAR_EVENTO', 'events', id, {
    entidad: existente.title,
    antes: { status: existente.status },
    despues: { status: 'cancelled' },
  });

  revalidatePath('/eventos');
  revalidatePath(`/eventos/${id}`);
  return { success: true, data: undefined };
}

export async function inscribirseEventoAction(eventId: string): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const evento = await getEventById(eventId);
  if (!evento || evento.status !== 'published') {
    return { success: false, error: 'Este evento no está disponible para inscripciones' };
  }

  const yaInscrito = await getEventRegistration(eventId, user.id);
  if (yaInscrito) return { success: false, error: 'Ya estás inscrito en este evento' };

  if (evento.capacity !== null) {
    const inscritos = await countEventRegistrations(eventId);
    if (inscritos >= evento.capacity) {
      return { success: false, error: 'Este evento ya alcanzó su cupo máximo' };
    }
  }

  await registerToEvent({ eventId, userId: user.id });

  if (evento.createdBy !== user.id) {
    await notificar({
      usuarioId: evento.createdBy,
      tipo: 'evento',
      titulo: 'Nueva inscripción en tu evento',
      mensaje: evento.title,
      url: `/eventos/${eventId}`,
    });
  }

  await logAudit(user.id, 'INSCRIBIRSE_EVENTO', 'event_registrations', eventId, {
    entidad: evento.title,
  });

  revalidatePath(`/eventos/${eventId}`);
  revalidatePath('/eventos');
  return { success: true, data: undefined };
}

export async function cancelarInscripcionAction(eventId: string): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  await cancelRegistrationQuery(eventId, user.id);

  await logAudit(user.id, 'CANCELAR_INSCRIPCION_EVENTO', 'event_registrations', eventId, {});

  revalidatePath(`/eventos/${eventId}`);
  revalidatePath('/eventos');
  return { success: true, data: undefined };
}

export async function subirImagenEventoAction(
  formData: FormData
): Promise<ActionResult<{ imageUrl: string }>> {
  const auth = await requirePermission('eventos.create');
  if (!auth.ok) return { success: false, error: auth.error };

  const file = formData.get('image') as File | null;
  if (!file || file.size === 0) return { success: false, error: 'Selecciona una imagen' };
  if (file.size > 5 * 1024 * 1024) return { success: false, error: 'La imagen no puede superar 5MB' };

  const extension = file.name.split('.').pop();
  const path = `${auth.userId}/${crypto.randomUUID()}.${extension}`;

  const adminClient = createAdminClient();
  const { error: uploadError } = await adminClient.storage
    .from('event-images')
    .upload(path, file, { contentType: file.type });

  if (uploadError) return { success: false, error: 'Error al subir la imagen' };

  const { data } = adminClient.storage.from('event-images').getPublicUrl(path);
  return { success: true, data: { imageUrl: data.publicUrl } };
}
