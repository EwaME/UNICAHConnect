import type { EstadoSolicitudTutoria } from '@/lib/db/schema/tutorias';

export type ParteSolicitud = 'tutor' | 'estudiante';
export type AccionSolicitud = 'aceptar' | 'rechazar' | 'completar' | 'cancelar';

type Transicion = {
  desde: readonly EstadoSolicitudTutoria[];
  hacia: EstadoSolicitudTutoria;
  partes: readonly ParteSolicitud[];
};

/**
 * pendiente → aceptada | rechazada | cancelada
 * aceptada  → completada | cancelada
 * rechazada, completada y cancelada son finales.
 */
export const TRANSICIONES: Record<AccionSolicitud, Transicion> = {
  aceptar: { desde: ['pendiente'], hacia: 'aceptada', partes: ['tutor'] },
  rechazar: { desde: ['pendiente'], hacia: 'rechazada', partes: ['tutor'] },
  completar: { desde: ['aceptada'], hacia: 'completada', partes: ['tutor'] },
  cancelar: { desde: ['pendiente', 'aceptada'], hacia: 'cancelada', partes: ['tutor', 'estudiante'] },
};

export const ESTADO_LABEL: Record<EstadoSolicitudTutoria, string> = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

export type ResultadoTransicion =
  | { ok: true; hacia: EstadoSolicitudTutoria }
  | { ok: false; error: string };

/** Quien es el usuario dentro de la solicitud; null si no participa (no puede verla). */
export function parteEnSolicitud(
  solicitud: { tutorId: string; estudianteId: string },
  userId: string
): ParteSolicitud | null {
  if (solicitud.tutorId === userId) return 'tutor';
  if (solicitud.estudianteId === userId) return 'estudiante';
  return null;
}

export function evaluarTransicion(
  estado: EstadoSolicitudTutoria,
  accion: AccionSolicitud,
  parte: ParteSolicitud | null
): ResultadoTransicion {
  if (!parte) return { ok: false, error: 'Solicitud no encontrada' };

  const transicion = TRANSICIONES[accion];
  if (!transicion.partes.includes(parte)) {
    return { ok: false, error: 'No puedes realizar esta acción sobre la solicitud' };
  }
  if (!transicion.desde.includes(estado)) {
    return { ok: false, error: `La solicitud está ${ESTADO_LABEL[estado].toLowerCase()} y ya no admite este cambio` };
  }
  return { ok: true, hacia: transicion.hacia };
}

/** Acciones que la UI puede ofrecer a esta parte en este estado. */
export function accionesDisponibles(
  estado: EstadoSolicitudTutoria,
  parte: ParteSolicitud
): AccionSolicitud[] {
  return (Object.keys(TRANSICIONES) as AccionSolicitud[]).filter(
    (accion) => evaluarTransicion(estado, accion, parte).ok
  );
}

export function evaluarValoracion(input: {
  estado: EstadoSolicitudTutoria;
  parte: ParteSolicitud | null;
  yaValorada: boolean;
}): { ok: true } | { ok: false; error: string } {
  if (input.parte !== 'estudiante') return { ok: false, error: 'Solo el estudiante puede valorar la tutoría' };
  if (input.estado !== 'completada') return { ok: false, error: 'Solo puedes valorar tutorías completadas' };
  if (input.yaValorada) return { ok: false, error: 'Ya valoraste esta tutoría' };
  return { ok: true };
}

export const DIAS_SEMANA: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

export const MODALIDAD_LABEL = {
  presencial: 'Presencial',
  virtual: 'Virtual',
  ambas: 'Presencial o virtual',
} as const;

// Fijo a Honduras: el servidor corre en UTC y el navegador puede estar en otra zona.
const ZONA_HORARIA = 'America/Tegucigalpa';
const fechaHoraFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'full', timeStyle: 'short', timeZone: ZONA_HORARIA });
const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeZone: ZONA_HORARIA });

/**
 * Formatear solo en el servidor y pasar el texto al cliente: si cada lado formatea,
 * pueden diferir (zona horaria, version de ICU) y React lanza error de hidratacion.
 */
export function formatFechaHora(fecha: Date) {
  return fechaHoraFmt.format(fecha);
}

export function formatFecha(fecha: Date) {
  return fechaFmt.format(fecha);
}

/** "13:00:00" → "13:00" */
export function formatHora(hora: string) {
  return hora.slice(0, 5);
}
