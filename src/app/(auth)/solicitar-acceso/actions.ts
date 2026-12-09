'use server';

import { solicitudAccesoSchema } from '@/lib/validations/solicitudes';
import {
  crearSolicitud,
  existePerfilConCorreo,
  existeSolicitudPendiente,
  contarSolicitudesPendientes,
} from '@/lib/db/queries/solicitudes';
import type { ActionResult } from '@/types';

// Tope de solicitudes pendientes: frena el relleno masivo del formulario publico.
const MAX_PENDIENTES = 200;

export async function solicitarAccesoAction(input: unknown): Promise<ActionResult> {
  const parsed = solicitudAccesoSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos no válidos.' };
  }
  const d = parsed.data;

  // Honeypot: se responde igual que un exito para no dar pistas a bots.
  if (d.sitioWeb) return { success: true, data: undefined };

  try {
    if (await existePerfilConCorreo(d.correo)) {
      return { success: false, error: 'Ya existe una cuenta con ese correo. Inicia sesión.' };
    }
    if (await existeSolicitudPendiente(d.correo)) {
      return { success: false, error: 'Ya tienes una solicitud pendiente de revisión.' };
    }
    if ((await contarSolicitudesPendientes()) >= MAX_PENDIENTES) {
      return { success: false, error: 'Hay demasiadas solicitudes en revisión. Intenta más tarde.' };
    }

    await crearSolicitud({
      nombres: d.nombres,
      apellidos: d.apellidos,
      correo: d.correo,
      telefono: d.telefono || null,
      numeroCuenta: d.numeroCuenta || null,
      carrera: d.carrera,
      anioEgreso: d.anioEgreso,
      mensaje: d.mensaje || null,
    });
    return { success: true, data: undefined };
  } catch (err) {
    console.error('Error al crear solicitud de acceso:', err);
    return { success: false, error: 'No se pudo enviar la solicitud. Intenta nuevamente.' };
  }
}
