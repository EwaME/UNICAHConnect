import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  accionesDisponibles,
  evaluarTransicion,
  evaluarValoracion,
  parteEnSolicitud,
} from './tutorias';
import type { EstadoSolicitudTutoria } from '@/lib/db/schema/tutorias';

const TODOS: EstadoSolicitudTutoria[] = ['pendiente', 'aceptada', 'rechazada', 'completada', 'cancelada'];

describe('parteEnSolicitud', () => {
  const solicitud = { tutorId: 'tutor', estudianteId: 'est' };

  it('identifica a cada parte', () => {
    assert.equal(parteEnSolicitud(solicitud, 'tutor'), 'tutor');
    assert.equal(parteEnSolicitud(solicitud, 'est'), 'estudiante');
  });

  it('un tercero no participa en la solicitud', () => {
    assert.equal(parteEnSolicitud(solicitud, 'otro'), null);
  });
});

describe('evaluarTransicion', () => {
  it('flujo feliz: pendiente → aceptada → completada', () => {
    assert.deepEqual(evaluarTransicion('pendiente', 'aceptar', 'tutor'), { ok: true, hacia: 'aceptada' });
    assert.deepEqual(evaluarTransicion('aceptada', 'completar', 'tutor'), { ok: true, hacia: 'completada' });
  });

  it('el tutor puede rechazar una pendiente', () => {
    assert.deepEqual(evaluarTransicion('pendiente', 'rechazar', 'tutor'), { ok: true, hacia: 'rechazada' });
  });

  it('ambas partes pueden cancelar pendiente o aceptada', () => {
    for (const parte of ['tutor', 'estudiante'] as const) {
      for (const estado of ['pendiente', 'aceptada'] as const) {
        assert.deepEqual(evaluarTransicion(estado, 'cancelar', parte), { ok: true, hacia: 'cancelada' });
      }
    }
  });

  it('el estudiante no puede aceptar, rechazar ni completar', () => {
    for (const accion of ['aceptar', 'rechazar', 'completar'] as const) {
      for (const estado of TODOS) {
        assert.equal(evaluarTransicion(estado, accion, 'estudiante').ok, false);
      }
    }
  });

  it('no se puede completar sin haber aceptado', () => {
    assert.equal(evaluarTransicion('pendiente', 'completar', 'tutor').ok, false);
  });

  it('los estados finales no admiten cambios', () => {
    for (const estado of ['rechazada', 'completada', 'cancelada'] as const) {
      for (const accion of ['aceptar', 'rechazar', 'completar', 'cancelar'] as const) {
        assert.equal(evaluarTransicion(estado, accion, 'tutor').ok, false, `${estado} + ${accion}`);
        assert.equal(evaluarTransicion(estado, accion, 'estudiante').ok, false, `${estado} + ${accion}`);
      }
    }
  });

  it('un tercero no puede hacer nada', () => {
    for (const estado of TODOS) {
      for (const accion of ['aceptar', 'rechazar', 'completar', 'cancelar'] as const) {
        assert.equal(evaluarTransicion(estado, accion, null).ok, false);
      }
    }
  });
});

describe('accionesDisponibles', () => {
  it('ofrece al tutor las acciones de cada estado', () => {
    assert.deepEqual(accionesDisponibles('pendiente', 'tutor'), ['aceptar', 'rechazar', 'cancelar']);
    assert.deepEqual(accionesDisponibles('aceptada', 'tutor'), ['completar', 'cancelar']);
    assert.deepEqual(accionesDisponibles('completada', 'tutor'), []);
  });

  it('al estudiante solo le ofrece cancelar', () => {
    assert.deepEqual(accionesDisponibles('pendiente', 'estudiante'), ['cancelar']);
    assert.deepEqual(accionesDisponibles('aceptada', 'estudiante'), ['cancelar']);
    assert.deepEqual(accionesDisponibles('rechazada', 'estudiante'), []);
  });
});

describe('evaluarValoracion', () => {
  it('el estudiante valora una tutoría completada una sola vez', () => {
    assert.deepEqual(evaluarValoracion({ estado: 'completada', parte: 'estudiante', yaValorada: false }), { ok: true });
    assert.equal(evaluarValoracion({ estado: 'completada', parte: 'estudiante', yaValorada: true }).ok, false);
  });

  it('nadie valora una tutoría sin completar', () => {
    for (const estado of ['pendiente', 'aceptada', 'rechazada', 'cancelada'] as const) {
      assert.equal(evaluarValoracion({ estado, parte: 'estudiante', yaValorada: false }).ok, false, estado);
    }
  });

  it('ni el tutor ni un tercero pueden valorar', () => {
    assert.equal(evaluarValoracion({ estado: 'completada', parte: 'tutor', yaValorada: false }).ok, false);
    assert.equal(evaluarValoracion({ estado: 'completada', parte: null, yaValorada: false }).ok, false);
  });
});
