import { eq, ilike, or, desc, count } from 'drizzle-orm';
import { db } from '@/lib/db';
import { perfiles } from '@/lib/db/schema';
import type { NuevoPerfil } from '@/lib/db/schema';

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

export async function actualizarPerfil(id: string, data: Partial<NuevoPerfil>) {
  const [row] = await db
    .update(perfiles)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(perfiles.id, id))
    .returning();
  return row;
}

export async function listarUsuarios(busqueda?: string) {
  if (busqueda) {
    return db
      .select()
      .from(perfiles)
      .where(
        or(
          ilike(perfiles.nombres, `%${busqueda}%`),
          ilike(perfiles.apellidos, `%${busqueda}%`),
          ilike(perfiles.correoInstitucional, `%${busqueda}%`)
        )
      )
      .orderBy(desc(perfiles.createdAt));
  }
  return db.select().from(perfiles).orderBy(desc(perfiles.createdAt));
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
