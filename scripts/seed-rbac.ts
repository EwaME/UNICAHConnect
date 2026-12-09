/**
 * Siembra el catalogo de permisos y los roles de plataforma definidos en
 * src/lib/rbac/roles.ts (Administrador, Moderador, Docente, Estudiante) con sus permisos.
 * Idempotente: se puede correr de nuevo tras agregar permisos o cambiar un rol.
 *
 * Uso: pnpm seed:rbac
 * Requiere DATABASE_URL en .env.local.
 */
import './load-env';
import { db } from '../src/lib/db';
import { roles, permissions, rolePermissions } from '../src/lib/db/schema';
import { PERMISSIONS } from '../src/lib/rbac/permissions';
import { ROLES, ROLES_ORDEN } from '../src/lib/rbac/roles';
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
    await db.update(roles).set({ descripcion }).where(eq(roles.id, role.id));
    console.log(`  Rol "${nombre}" ya existe.`);
  }
  return role;
}

async function main() {
  const allPerms = await seedPermissions();
  const permBySlug = new Map(allPerms.map((p) => [p.slug, p]));

  console.log('\nCreando roles y asignando permisos...');
  for (const clave of ROLES_ORDEN) {
    const def = ROLES[clave];
    const role = await upsertRole(def.nombre, def.descripcion);

    const objetivo =
      def.permisos === 'todos'
        ? allPerms
        : def.permisos.flatMap((slug) => {
            const perm = permBySlug.get(slug);
            if (!perm) console.warn(`  ! Permiso "${slug}" de ${def.nombre} no existe en el catalogo.`);
            return perm ? [perm] : [];
          });

    for (const perm of objetivo) {
      await db.insert(rolePermissions).values({ roleId: role.id, permissionId: perm.id }).onConflictDoNothing();
    }
    console.log(`    ${def.nombre}: ${objetivo.length} permisos.`);
  }

  console.log('\n✓ Listo. Los usuarios nuevos reciben el rol Estudiante; asigna los demas desde /admin/usuarios.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
