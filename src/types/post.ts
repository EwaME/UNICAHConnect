export interface PostAuthor {
  id: string;
  nombres: string;
  apellidos: string;
  avatarUrl?: string | null;
  carrera?: string | null;
}

export interface Category {
  id: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
}

export interface Comment {
  id: string;
  postId: string;
  autorId: string;
  contenido: string;
  createdAt: string;
  autor?: PostAuthor;
}

export interface Post {
  id: string;
  titulo?: string | null;
  contenido: string;
  imagenUrl?: string | null;
  categoriaId?: string | null;
  autorId: string;
  createdAt: string;
  updatedAt?: string;
  likesCount: number;
  commentsCount: number;
  hasLiked?: boolean;
  autor?: PostAuthor;
  categoria?: Category;
}

export interface PostFilters {
  search?: string;
  categoriaId?: string;
  /** RF-03: lo fija el servidor desde la cookie del selector, no el cliente. */
  campusId?: string | null;
  page?: number;
  pageSize?: number;
}

export interface CreatePostInput {
  titulo?: string;
  contenido: string;
  categoriaId?: string;
  imagenUrl?: string;
}
