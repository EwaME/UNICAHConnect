'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { uploadGaleriaImagen } from '@/lib/supabase/storage';
import {
  listarPostsQuery,
  obtenerPostPorIdQuery,
  crearPostQuery,
  alternarLikeQuery,
  agregarComentarioQuery,
  listarComentariosQuery,
  listarCategoriasQuery,
  cambiarBorradoPost,
} from '@/lib/db/queries/posts';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import { logAudit } from '@/lib/audit/log-audit';
import type { ActionResult } from '@/types';
import { asegurarPerfilUsuario } from '@/lib/db/queries/perfiles';
import { notificar } from '@/lib/db/queries/notificaciones';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';
import type { Post, Category, Comment, PostFilters } from '@/types/post';

export async function getPosts(filters: PostFilters = {}): Promise<{ success: boolean; data: Post[]; error?: string }> {
  try {
    const user = await getActiveUser();

    const { campusId } = await getCampusSeleccionado();
    const posts = await listarPostsQuery({ ...filters, campusId }, user?.id);
    return { success: true, data: posts };
  } catch (error: any) {
    console.error('Error al obtener posts:', error);
    return { success: false, data: [], error: 'Error al cargar las publicaciones' };
  }
}

export async function getPostById(postId: string): Promise<{ success: boolean; data?: Post; error?: string }> {
  try {
    const user = await getActiveUser();

    const post = await obtenerPostPorIdQuery(postId, user?.id);
    if (!post) return { success: false, error: 'Publicación no encontrada' };

    return { success: true, data: post };
  } catch (error: any) {
    console.error('Error al obtener post:', error);
    return { success: false, error: 'Error al cargar la publicación' };
  }
}

export async function createPostAction(formData: FormData): Promise<{ success: boolean; data?: Post; error?: string }> {
  try {
    const user = await getActiveUser();

    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para publicar' };
    }

    await asegurarPerfilUsuario(user.id, user.email, user.user_metadata);

    const titulo = (formData.get('titulo') as string) || '';
    const contenido = (formData.get('contenido') as string) || '';
    const categoriaId = (formData.get('categoriaId') as string) || '';
    const imagenUrlDirecta = (formData.get('imagenUrlDirecta') as string) || undefined;
    const imagenFile = formData.get('imagen') as File | null;

    if (!contenido.trim() || contenido.trim().length < 5) {
      return { success: false, error: 'El contenido debe tener al menos 5 caracteres' };
    }

    let imagenUrl: string | undefined = imagenUrlDirecta;

    if (!imagenUrl && imagenFile && imagenFile.size > 0 && imagenFile.name !== 'undefined') {
      try {
        imagenUrl = await uploadGaleriaImagen(imagenFile);
      } catch (err: any) {
        return { success: false, error: err.message || 'Error al subir la imagen a Supabase Storage' };
      }
    }

    const created = await crearPostQuery(user.id, {
      titulo,
      contenido,
      categoriaId,
      imagenUrl,
    });

    revalidatePath('/feed');
    return { success: true, data: created };
  } catch (error: any) {
    console.error('Error al crear publicación:', error);
    return { success: false, error: 'Error al crear la publicación en la base de datos' };
  }
}

export async function toggleLikeAction(postId: string): Promise<{ success: boolean; data?: { liked: boolean; likesCount: number }; error?: string }> {
  try {
    const user = await getActiveUser();

    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para dar me gusta' };
    }

    await asegurarPerfilUsuario(user.id, user.email, user.user_metadata);

    const post = await obtenerPostPorIdQuery(postId, user.id);
    if (!post) return { success: false, error: 'Publicación no encontrada' };

    const result = await alternarLikeQuery(postId, user.id);
    if (result.liked) {
      if (post.autorId !== user.id) {
        await notificar({
          usuarioId: post.autorId,
          tipo: 'like',
          titulo: 'A alguien le gustó tu publicación',
          mensaje: post.titulo ?? undefined,
          url: `/feed/${postId}`,
        });
      }
    }
    revalidatePath('/feed');
    revalidatePath(`/feed/${postId}`);

    return { success: true, data: result };
  } catch (error: any) {
    console.error('Error en me gusta:', error);
    return { success: false, error: 'No se pudo procesar la reacción' };
  }
}

export async function addCommentAction(postId: string, content: string): Promise<{ success: boolean; data?: Comment; error?: string }> {
  try {
    const user = await getActiveUser();

    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para comentar' };
    }

    await asegurarPerfilUsuario(user.id, user.email, user.user_metadata);

    if (!content.trim()) {
      return { success: false, error: 'El comentario no puede estar vacío' };
    }

    const post = await obtenerPostPorIdQuery(postId, user.id);
    if (!post) return { success: false, error: 'Publicación no encontrada' };

    const comment = await agregarComentarioQuery(postId, user.id, content.trim());
    if (post.autorId !== user.id) {
      await notificar({
        usuarioId: post.autorId,
        tipo: 'comentario',
        titulo: 'Nuevo comentario en tu publicación',
        mensaje: content.trim().slice(0, 140),
        url: `/feed/${postId}`,
      });
    }
    revalidatePath('/feed');
    revalidatePath(`/feed/${postId}`);

    return { success: true, data: comment };
  } catch (error: any) {
    console.error('Error al comentar:', error);
    return { success: false, error: 'Error al publicar el comentario' };
  }
}

/** Borrado lógico: lo puede hacer el autor o quien tenga `publicaciones.deactivate`. */
export async function deletePostAction(postId: string): Promise<ActionResult> {
  try {
    const user = await getActiveUser();
    if (!user) return { success: false, error: 'Debes iniciar sesión' };

    const post = await obtenerPostPorIdQuery(postId);
    if (!post) return { success: false, error: 'Publicación no encontrada' };

    const esAutor = post.autorId === user.id;
    if (!esAutor && !can(await getUserPermissions(user.id), 'publicaciones.deactivate')) {
      return { success: false, error: 'No tienes permiso para borrar esta publicación' };
    }

    await cambiarBorradoPost(postId, true);

    await logAudit(user.id, esAutor ? 'BORRAR_PUBLICACION' : 'RETIRAR_PUBLICACION', 'posts', postId, {
      entidad: post.titulo ?? post.contenido.slice(0, 80),
      antes: { borrado: false },
      despues: { borrado: true },
    });

    revalidatePath('/feed');
    revalidatePath(`/feed/${postId}`);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error al borrar publicación:', error);
    return { success: false, error: 'No se pudo borrar la publicación' };
  }
}

export async function getCategoriesAction(): Promise<{ success: boolean; data: Category[] }> {
  try {
    const categories = await listarCategoriasQuery();
    return { success: true, data: categories };
  } catch (error) {
    return { success: false, data: [] };
  }
}
