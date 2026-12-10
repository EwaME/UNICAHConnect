import { db } from '../index';
import { posts, categoriasPosts, likesPosts, comentariosPosts, perfiles } from '../schema';
import { eq, and, desc, sql, ilike } from 'drizzle-orm';
import { filtroCampus } from './catalogos';
import type { Post, Category, Comment, PostFilters, CreatePostInput } from '@/types/post';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-anuncios', nombre: 'Anuncios Generales', slug: 'anuncios-generales', descripcion: 'Información general para todo el campus' },
  { id: 'cat-dudas', nombre: 'Dudas Académicas', slug: 'dudas-academicas', descripcion: 'Consultas sobre asignaturas y trámites' },
  { id: 'cat-proyectos', nombre: 'Proyectos y Tareas', slug: 'proyectos-tareas', descripcion: 'Colaboración y grupos de trabajo' },
  { id: 'cat-eventos', nombre: 'Eventos', slug: 'eventos', descripcion: 'Actividades, conferencias y talleres' },
  { id: 'cat-recursos', nombre: 'Recursos', slug: 'recursos', descripcion: 'Material didáctico y guías de estudio' },
];

export async function listarCategoriasQuery(): Promise<Category[]> {
  try {
    const list = await db.select().from(categoriasPosts).where(eq(categoriasPosts.activo, true));
    if (list.length > 0) {
      return list.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        slug: c.slug,
        descripcion: c.descripcion,
      }));
    }
    return DEFAULT_CATEGORIES;
  } catch (error) {
    console.warn('Usando categorías predeterminadas:', error);
    return DEFAULT_CATEGORIES;
  }
}

export async function listarPostsQuery(
  filters: PostFilters = {},
  currentUserId?: string
): Promise<Post[]> {
  try {
    const query = db
      .select({
        id: posts.id,
        titulo: posts.titulo,
        contenido: posts.contenido,
        imagenUrl: posts.imagenUrl,
        categoriaId: posts.categoriaId,
        autorId: posts.autorId,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        autorNombres: perfiles.nombres,
        autorApellidos: perfiles.apellidos,
        autorAvatarUrl: perfiles.avatarUrl,
        autorCarrera: perfiles.carrera,
        categoriaNombre: categoriasPosts.nombre,
        categoriaSlug: categoriasPosts.slug,
      })
      .from(posts)
      .leftJoin(perfiles, eq(posts.autorId, perfiles.id))
      .leftJoin(categoriasPosts, eq(posts.categoriaId, categoriasPosts.id))
      .where(and(eq(posts.borrado, false), filtroCampus(posts.campusId, filters.campusId ?? null)))
      .orderBy(desc(posts.createdAt));

    const rows = await query;

    // Fetch counts and likes in parallel
    const postIds = rows.map((r) => r.id);

    // Likes count & comment counts
    const mapped: Post[] = await Promise.all(
      rows.map(async (row) => {
        let likesCount = 0;
        let commentsCount = 0;
        let hasLiked = false;

        try {
          const [likesRes] = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(likesPosts)
            .where(eq(likesPosts.postId, row.id));
          likesCount = likesRes?.count ?? 0;

          const [commentsRes] = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(comentariosPosts)
            .where(and(eq(comentariosPosts.postId, row.id), eq(comentariosPosts.borrado, false)));
          commentsCount = commentsRes?.count ?? 0;

          if (currentUserId) {
            const [userLike] = await db
              .select({ id: likesPosts.id })
              .from(likesPosts)
              .where(and(eq(likesPosts.postId, row.id), eq(likesPosts.usuarioId, currentUserId)));
            hasLiked = Boolean(userLike);
          }
        } catch (e) {
          console.error('Error al obtener contadores para post:', row.id, e);
        }

        const cat = row.categoriaId
          ? {
              id: row.categoriaId,
              nombre: row.categoriaNombre ?? 'General',
              slug: row.categoriaSlug ?? 'general',
            }
          : DEFAULT_CATEGORIES.find((c) => c.id === row.categoriaId) ?? undefined;

        return {
          id: row.id,
          titulo: row.titulo,
          contenido: row.contenido,
          imagenUrl: row.imagenUrl,
          categoriaId: row.categoriaId,
          autorId: row.autorId,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          likesCount,
          commentsCount,
          hasLiked,
          autor: {
            id: row.autorId,
            nombres: row.autorNombres ?? 'Estudiante',
            apellidos: row.autorApellidos ?? 'UNICAH',
            avatarUrl: row.autorAvatarUrl,
            carrera: row.autorCarrera,
          },
          categoria: cat,
        };
      })
    );

    // Filter by search & category in-memory if needed
    return mapped.filter((p) => {
      const matchCat = !filters.categoriaId || p.categoriaId === filters.categoriaId;
      const search = filters.search?.toLowerCase().trim();
      const matchSearch =
        !search ||
        (p.titulo && p.titulo.toLowerCase().includes(search)) ||
        p.contenido.toLowerCase().includes(search) ||
        `${p.autor?.nombres} ${p.autor?.apellidos}`.toLowerCase().includes(search);

      return matchCat && matchSearch;
    });
  } catch (error) {
    console.error('Error en listarPostsQuery:', error);
    return [];
  }
}

export async function obtenerPostPorIdQuery(
  postId: string,
  currentUserId?: string
): Promise<Post | null> {
  try {
    const [row] = await db
      .select({
        id: posts.id,
        titulo: posts.titulo,
        contenido: posts.contenido,
        imagenUrl: posts.imagenUrl,
        categoriaId: posts.categoriaId,
        autorId: posts.autorId,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        autorNombres: perfiles.nombres,
        autorApellidos: perfiles.apellidos,
        autorAvatarUrl: perfiles.avatarUrl,
        autorCarrera: perfiles.carrera,
        categoriaNombre: categoriasPosts.nombre,
        categoriaSlug: categoriasPosts.slug,
      })
      .from(posts)
      .leftJoin(perfiles, eq(posts.autorId, perfiles.id))
      .leftJoin(categoriasPosts, eq(posts.categoriaId, categoriasPosts.id))
      .where(and(eq(posts.id, postId), eq(posts.borrado, false)));

    if (!row) return null;

    const [likesRes] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(likesPosts)
      .where(eq(likesPosts.postId, row.id));

    const [commentsRes] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(comentariosPosts)
      .where(and(eq(comentariosPosts.postId, row.id), eq(comentariosPosts.borrado, false)));

    let hasLiked = false;
    if (currentUserId) {
      const [userLike] = await db
        .select({ id: likesPosts.id })
        .from(likesPosts)
        .where(and(eq(likesPosts.postId, row.id), eq(likesPosts.usuarioId, currentUserId)));
      hasLiked = Boolean(userLike);
    }

    return {
      id: row.id,
      titulo: row.titulo,
      contenido: row.contenido,
      imagenUrl: row.imagenUrl,
      categoriaId: row.categoriaId,
      autorId: row.autorId,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      likesCount: likesRes?.count ?? 0,
      commentsCount: commentsRes?.count ?? 0,
      hasLiked,
      autor: {
        id: row.autorId,
        nombres: row.autorNombres ?? 'Estudiante',
        apellidos: row.autorApellidos ?? 'UNICAH',
        avatarUrl: row.autorAvatarUrl,
        carrera: row.autorCarrera,
      },
      categoria: row.categoriaId
        ? { id: row.categoriaId, nombre: row.categoriaNombre ?? 'General', slug: row.categoriaSlug ?? 'general' }
        : undefined,
    };
  } catch (error) {
    console.error('Error en obtenerPostPorIdQuery:', error);
    return null;
  }
}

export async function crearPostQuery(
  autorId: string,
  data: CreatePostInput
): Promise<Post> {
  const [inserted] = await db
    .insert(posts)
    .values({
      autorId,
      titulo: data.titulo || null,
      contenido: data.contenido,
      imagenUrl: data.imagenUrl || null,
      categoriaId: data.categoriaId && data.categoriaId.length === 36 ? data.categoriaId : null,
    })
    .returning();

  const fetched = await obtenerPostPorIdQuery(inserted.id, autorId);
  if (fetched) return fetched;

  return {
    id: inserted.id,
    titulo: inserted.titulo,
    contenido: inserted.contenido,
    imagenUrl: inserted.imagenUrl,
    categoriaId: inserted.categoriaId,
    autorId: inserted.autorId,
    createdAt: inserted.createdAt.toISOString(),
    likesCount: 0,
    commentsCount: 0,
    hasLiked: false,
  };
}

export async function alternarLikeQuery(
  postId: string,
  usuarioId: string
): Promise<{ liked: boolean; likesCount: number }> {
  const [existente] = await db
    .select()
    .from(likesPosts)
    .where(and(eq(likesPosts.postId, postId), eq(likesPosts.usuarioId, usuarioId)));

  if (existente) {
    await db
      .delete(likesPosts)
      .where(and(eq(likesPosts.postId, postId), eq(likesPosts.usuarioId, usuarioId)));
  } else {
    await db.insert(likesPosts).values({ postId, usuarioId });
  }

  const [likesRes] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(likesPosts)
    .where(eq(likesPosts.postId, postId));

  return {
    liked: !existente,
    likesCount: likesRes?.count ?? 0,
  };
}

export async function agregarComentarioQuery(
  postId: string,
  autorId: string,
  contenido: string
): Promise<Comment> {
  const [inserted] = await db
    .insert(comentariosPosts)
    .values({ postId, autorId, contenido })
    .returning();

  const [autor] = await db
    .select({
      id: perfiles.id,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
      avatarUrl: perfiles.avatarUrl,
      carrera: perfiles.carrera,
    })
    .from(perfiles)
    .where(eq(perfiles.id, autorId));

  return {
    id: inserted.id,
    postId: inserted.postId,
    autorId: inserted.autorId,
    contenido: inserted.contenido,
    createdAt: inserted.createdAt.toISOString(),
    autor: autor
      ? {
          id: autor.id,
          nombres: autor.nombres,
          apellidos: autor.apellidos,
          avatarUrl: autor.avatarUrl,
          carrera: autor.carrera,
        }
      : undefined,
  };
}

export async function listarComentariosQuery(postId: string): Promise<Comment[]> {
  try {
    const list = await db
      .select({
        id: comentariosPosts.id,
        postId: comentariosPosts.postId,
        autorId: comentariosPosts.autorId,
        contenido: comentariosPosts.contenido,
        createdAt: comentariosPosts.createdAt,
        autorNombres: perfiles.nombres,
        autorApellidos: perfiles.apellidos,
        autorAvatarUrl: perfiles.avatarUrl,
        autorCarrera: perfiles.carrera,
      })
      .from(comentariosPosts)
      .leftJoin(perfiles, eq(comentariosPosts.autorId, perfiles.id))
      .where(and(eq(comentariosPosts.postId, postId), eq(comentariosPosts.borrado, false)))
      .orderBy(comentariosPosts.createdAt);

    return list.map((item) => ({
      id: item.id,
      postId: item.postId,
      autorId: item.autorId,
      contenido: item.contenido,
      createdAt: item.createdAt.toISOString(),
      autor: {
        id: item.autorId,
        nombres: item.autorNombres ?? 'Estudiante',
        apellidos: item.autorApellidos ?? 'UNICAH',
        avatarUrl: item.autorAvatarUrl,
        carrera: item.autorCarrera,
      },
    }));
  } catch (error) {
    console.error('Error al listar comentarios:', error);
    return [];
  }
}

/** Panel admin: incluye las borradas para poder restaurarlas. */
export async function contarPostsAdmin() {
  return db.$count(posts);
}

export async function listarPostsAdmin(pagina = 1) {
  return db
    .select({
      id: posts.id,
      titulo: posts.titulo,
      contenido: posts.contenido,
      borrado: posts.borrado,
      createdAt: posts.createdAt,
      autorNombres: perfiles.nombres,
      autorApellidos: perfiles.apellidos,
      categoria: categoriasPosts.nombre,
    })
    .from(posts)
    .leftJoin(perfiles, eq(posts.autorId, perfiles.id))
    .leftJoin(categoriasPosts, eq(posts.categoriaId, categoriasPosts.id))
    .orderBy(desc(posts.createdAt))
    .limit(POR_PAGINA)
    .offset(desplazamiento(pagina));
}

export type PostAdmin = Awaited<ReturnType<typeof listarPostsAdmin>>[number];

export async function cambiarBorradoPost(postId: string, borrado: boolean) {
  const [row] = await db
    .update(posts)
    .set({ borrado, updatedAt: new Date() })
    .where(eq(posts.id, postId))
    .returning({ id: posts.id, autorId: posts.autorId, titulo: posts.titulo, contenido: posts.contenido });
  return row ?? null;
}
