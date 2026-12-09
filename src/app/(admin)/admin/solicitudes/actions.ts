'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit/log-audit';
import { actualizarPerfil } from '@/lib/db/queries/perfiles';
import { notificar } from '@/lib/db/queries/notificaciones';
import {
  getSolicitudById,
  existePerfilConCorreo,
  resolverSolicitud,
  revertirSolicitudAPendiente,
  vincularUsuarioASolicitud,
} from '@/lib/db/queries/solicitudes';
import { rechazoSolicitudSchema } from '@/lib/validations/solicitudes';
import type { ActionResult } from '@/types';

function generarPasswordTemporal() {
  // Prefijo fijo garantiza mayuscula, minuscula, simbolo y digito; el resto es aleatorio.
  return `Uc-${randomBytes(9).toString('base64url')}7`;
}

export async function aprobarSolicitudAction(
  id: string
): Promise<ActionResult<{ correo: string; passwordTemporal: string }>> {
  const auth = await requirePermission('solicitudes.edit');
  if (!auth.ok) return { success: false, error: auth.error };

  const solicitud = await getSolicitudById(id);
  if (!solicitud) return { success: false, error: 'Solicitud no encontrada.' };
  if (solicitud.estado !== 'pendiente') return { success: false, error: 'Esta solicitud ya fue resuelta.' };
  if (await existePerfilConCorreo(solicitud.correo)) {
    return { success: false, error: 'Ya existe una cuenta con ese correo.' };
  }

  // Se aprueba primero porque el trigger de dominio exige la solicitud aprobada para crear la cuenta.
  const aprobada = await resolverSolicitud(id, 'aprobada', auth.userId);
  if (!aprobada) return { success: false, error: 'Esta solicitud ya fue resuelta.' };

  const passwordTemporal = generarPasswordTemporal();
  const { data, error } = await createAdminClient().auth.admin.createUser({
    email: solicitud.correo,
    password: passwordTemporal,
    email_confirm: true,
    user_metadata: {
      nombres: solicitud.nombres,
      apellidos: solicitud.apellidos,
      telefono: solicitud.telefono,
      carrera: solicitud.carrera,
    },
  });

  if (error || !data.user) {
    console.error('Error al crear la cuenta del graduado:', error);
    await revertirSolicitudAPendiente(id);
    return { success: false, error: 'No se pudo crear la cuenta. La solicitud sigue pendiente.' };
  }

  await vincularUsuarioASolicitud(id, data.user.id);
  if (solicitud.numeroCuenta) {
    await actualizarPerfil(data.user.id, { numeroCuenta: solicitud.numeroCuenta });
  }
  await notificar({
    usuarioId: data.user.id,
    tipo: 'cuenta',
    titulo: '¡Bienvenido a UNICAH Connect!',
    mensaje: 'Tu solicitud de acceso fue aprobada. Completa tu perfil para empezar.',
    url: '/perfil',
  });
  await logAudit(auth.userId, 'APROBAR_SOLICITUD_ACCESO', 'solicitudes_acceso', id, {
    entidad: solicitud.correo,
    despues: { estado: 'aprobada', usuarioId: data.user.id },
  });
  revalidatePath('/admin/solicitudes');
  return { success: true, data: { correo: solicitud.correo, passwordTemporal } };
}

export async function rechazarSolicitudAction(id: string, motivo: string): Promise<ActionResult> {
  const auth = await requirePermission('solicitudes.edit');
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = rechazoSolicitudSchema.safeParse({ motivo });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Motivo no válido.' };

  const solicitud = await getSolicitudById(id);
  if (!solicitud) return { success: false, error: 'Solicitud no encontrada.' };

  const rechazada = await resolverSolicitud(id, 'rechazada', auth.userId, { motivoRechazo: parsed.data.motivo });
  if (!rechazada) return { success: false, error: 'Esta solicitud ya fue resuelta.' };

  await logAudit(auth.userId, 'RECHAZAR_SOLICITUD_ACCESO', 'solicitudes_acceso', id, {
    entidad: solicitud.correo,
    despues: { estado: 'rechazada', motivo: parsed.data.motivo },
  });
  revalidatePath('/admin/solicitudes');
  return { success: true, data: undefined };
}
