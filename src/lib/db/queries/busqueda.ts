import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import { posts, perfiles, categoriasPosts } from '@/lib/db/schema';
import { patronContiene } from '@/lib/helpers/escape-like';
import { filtroCampus } from './catalogos';
import { getResources } from './resources';

export const LIMITE_POR_SECCION = 10;

/** RF-07. Ambas secciones respetan el campus elegido (RF-03) y solo devuelven contenido visible. */
export async function buscarRecursos(texto: string, campusId: string | null) {
  return getResources({ search: texto, campusId, limit: LIMITE_POR_SECCION });
}

export async function buscarPublicaciones(texto: string, campusId: string | null) {
  const patron = patronContiene(texto);
  return db
    .select({
      id: posts.id,
      titulo: posts.titulo,
      contenido: posts.contenido,
      createdAt: posts.createdAt,
      autorNombres: perfiles.nombres,
      autorApellidos: perfiles.apellidos,
      categoriaNombre: categoriasPosts.nombre,
    })
    .from(posts)
    .leftJoin(perfiles, eq(posts.autorId, perfiles.id))
    .leftJoin(categoriasPosts, eq(posts.categoriaId, categoriasPosts.id))
    .where(
      and(
        eq(posts.borrado, false),
        filtroCampus(posts.campusId, campusId),
        or(ilike(posts.titulo, patron), ilike(posts.contenido, patron))
      )
    )
    .orderBy(desc(posts.createdAt))
    .limit(LIMITE_POR_SECCION);
}

export type PublicacionEncontrada = Awaited<ReturnType<typeof buscarPublicaciones>>[number];
