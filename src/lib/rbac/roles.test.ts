import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PERMISSION_SLUGS } from './permissions';
import { ROLES, ROLES_ORDEN } from './roles';
import { ADMIN_NAV } from '@/config/admin-nav';

const permisosDe = (rol: keyof typeof ROLES) => {
  const p = ROLES[rol].permisos;
  return new Set(p === 'todos' ? ALL_PERMISSION_SLUGS : p);
};

describe('catálogo de permisos', () => {
  it('no tiene slugs repetidos', () => {
    assert.equal(new Set(ALL_PERMISSION_SLUGS).size, ALL_PERMISSION_SLUGS.length);
  });

  it('cada permiso asignado a un rol existe en el catálogo (evita errores de tipeo)', () => {
    for (const rol of ROLES_ORDEN) {
      for (const slug of permisosDe(rol)) assert.ok(ALL_PERMISSION_SLUGS.includes(slug), `${rol}: ${slug}`);
    }
  });

  it('cada enlace del panel pide un permiso que existe', () => {
    for (const item of ADMIN_NAV) assert.ok(ALL_PERMISSION_SLUGS.includes(item.permission), item.href);
  });
});

describe('permisos por rol', () => {
  it('estudiante y docente no tienen permisos de panel', () => {
    assert.equal(permisosDe('estudiante').size, 0);
    assert.equal(permisosDe('docente').size, 0);
  });

  it('el moderador modera pero no administra usuarios ni roles', () => {
    const m = permisosDe('moderador');
    for (const slug of ['moderacion.view', 'moderacion.edit', 'publicaciones.deactivate', 'recursos.deactivate']) {
      assert.ok(m.has(slug), slug);
    }
    for (const slug of ['usuarios.deactivate', 'roles.edit', 'auditorias.view']) {
      assert.ok(!m.has(slug), slug);
    }
  });

  it('el administrador tiene todos los permisos', () => {
    assert.equal(permisosDe('admin').size, ALL_PERMISSION_SLUGS.length);
  });
});
