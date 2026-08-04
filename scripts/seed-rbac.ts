/**
 * Siembra permisos y crea los 3 roles del sistema:
 *   Administrador — acceso total al panel
 *   Docente       — acceso al portal (sin panel admin)
 *   Estudiante    — acceso al portal (sin panel admin)
 *
 * Uso: pnpm seed:rbac
 * Requiere DATABASE_URL en .env.local.
 */
import './load-env';
import { db } from '../src/lib/db';
import { roles, permissions, rolePermissions } from '../src/lib/db/schema';
import { PERMISSIONS } from '../src/lib/rbac/permissions';
import { eq } from 'drizzle-orm';

async function seedPermissions() {
  console.log('Sembrando permisos...');
  const inserted = [];
  for (const perm of PERMISSIONS) {
    const [row] = await db
      .insert(permissions)
      .values({ slug: perm.slug, modulo: perm.modulo, accion: perm.accion, label: perm.label })
      .onConflictDoUpdate({
        target: permissions.slug,
        set: { modulo: perm.modulo, accion: perm.accion, label: perm.label },
      })
      .returning();
    inserted.push(row);
  }
  console.log(`  ${inserted.length} permisos sembrados.`);
  return inserted;
}

async function upsertRole(nombre: string, descripcion: string) {
  let [role] = await db.select().from(roles).where(eq(roles.nombre, nombre));
  if (!role) {
    [role] = await db.insert(roles).values({ nombre, descripcion }).returning();
    console.log(`  Rol "${nombre}" creado.`);
  } else {
    console.log(`  Rol "${nombre}" ya existe.`);
  }
  return role;
}

async function main() {
  const allPerms = await seedPermissions();

  console.log('\nCreando roles...');
  const adminRole = await upsertRole('Administrador', 'Acceso total al panel de administración');
  await upsertRole('Docente', 'Docente del campus — acceso al portal');
  await upsertRole('Estudiante', 'Estudiante — acceso al portal');

  console.log('\nAsignando todos los permisos al Administrador...');
  for (const perm of allPerms) {
    await db
      .insert(rolePermissions)
      .values({ roleId: adminRole.id, permissionId: perm.id })
      .onConflictDoNothing();
  }

  console.log('\n✓ Listo. Asigna el rol "Administrador" a tu usuario en la tabla user_roles.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
