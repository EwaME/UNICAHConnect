import { eq, ilike, or, and, desc, count } from 'drizzle-orm';
import { db } from '@/lib/db';
import { perfiles } from '@/lib/db/schema';
import type { NuevoPerfil, RolUsuario } from '@/lib/db/schema';

export type { Perfil } from '@/lib/db/schema';

export async function getPerfilById(id: string) {
  const [row] = await db.select().from(perfiles).where(eq(perfiles.id, id)).limit(1);
  return row ?? null;
}

export async function getPerfilByEmail(correo: string) {
  const [row] = await db
    .select()
    .from(perfiles)
    .where(eq(perfiles.correoInstitucional, correo))
    .limit(1);
  return row ?? null;
}

export async function crearPerfil(data: NuevoPerfil) {
  const [row] = await db.insert(perfiles).values(data).returning();
  return row;
}

export async function asegurarPerfilUsuario(userId: string, email?: string, userMetadata?: any) {
  const existente = await getPerfilById(userId);
  if (existente) return existente;

  const nombres = userMetadata?.nombres || userMetadata?.full_name?.split(' ')[0] || email?.split('@')[0] || 'Estudiante';
  const apellidos = userMetadata?.apellidos || userMetadata?.full_name?.split(' ').slice(1).join(' ') || 'UNICAH';
  const correo = email || `${userId}@unicah.edu`;

  try {
    const [nuevo] = await db
      .insert(perfiles)
      .values({
        id: userId,
        nombres,
        apellidos,
        correoInstitucional: correo,
        carrera: userMetadata?.carrera || 'Campus Dios Espíritu Santo',
        rol: 'estudiante',
      })
      .onConflictDoNothing()
      .returning();

    return nuevo ?? (await getPerfilById(userId));
  } catch (err) {
    console.error('Error al asegurar perfil de usuario:', err);
    return null;
  }
}

export async function actualizarPerfil(id: string, data: Partial<NuevoPerfil>) {
  const [row] = await db
    .update(perfiles)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(perfiles.id, id))
    .returning();
  return row;
}

export async function listarUsuarios(busqueda?: string, rol?: RolUsuario) {
  const condiciones = [];

  if (busqueda) {
    condiciones.push(
      or(
        ilike(perfiles.nombres, `%${busqueda}%`),
        ilike(perfiles.apellidos, `%${busqueda}%`),
        ilike(perfiles.correoInstitucional, `%${busqueda}%`)
      )
    );
  }
  if (rol) {
    condiciones.push(eq(perfiles.rol, rol));
  }

  return db
    .select()
    .from(perfiles)
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(desc(perfiles.createdAt));
}

export async function contarUsuarios() {
  const [row] = await db.select({ total: count() }).from(perfiles);
  return row?.total ?? 0;
}

export async function desactivarUsuario(id: string) {
  const [row] = await db
    .update(perfiles)
    .set({ activo: false, updatedAt: new Date() })
    .where(eq(perfiles.id, id))
    .returning();
  return row;
}

export async function activarUsuario(id: string) {
  const [row] = await db
    .update(perfiles)
    .set({ activo: true, updatedAt: new Date() })
    .where(eq(perfiles.id, id))
    .returning();
  return row;
}

export async function cambiarRolUsuario(id: string, rol: RolUsuario) {
  const [row] = await db
    .update(perfiles)
    .set({ rol, updatedAt: new Date() })
    .where(eq(perfiles.id, id))
    .returning();
  return row;
}
