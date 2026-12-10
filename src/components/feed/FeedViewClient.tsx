'use client';

import { useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { PostCard } from './PostCard';
import { CreatePostModal } from './CreatePostModal';
import { FeedFilters } from './FeedFilters';
import { Button } from '@/components/ui/button';
import type { Post, Category } from '@/types/post';
import { useRouter } from 'next/navigation';

interface FeedViewClientProps {
  initialPosts?: Post[];
  categorias?: Category[];
  currentUserId?: string;
  puedeModerar?: boolean;
}

export function FeedViewClient({
  initialPosts = [],
  categorias = [],
  currentUserId,
  puedeModerar,
}: FeedViewClientProps) {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

  const filteredPosts = posts.filter((p) => {
    const matchesCategory = !selectedCategory || p.categoriaId === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      (p.titulo && p.titulo.toLowerCase().includes(query)) ||
      p.contenido.toLowerCase().includes(query) ||
      (p.autor && `${p.autor.nombres} ${p.autor.apellidos}`.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  function handlePostCreated(newPost: Post) {
    setPosts((prev) => [newPost, ...prev]);
    router.refresh();
  }

  function handlePostDeleted(deletedPostId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
  }

  return (
    <div className="space-y-6">
      {/* Banner Principal UNICAH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-primary p-6 sm:p-8 rounded-3xl text-white shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-white/90">
              Campus Dios Espíritu Santo
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
            Feed de Publicaciones
          </h1>
          <p className="text-xs sm:text-sm text-white/80 max-w-xl">
            Comunidad universitaria integral: avisos, dudas académicas, eventos y proyectos para todas las carreras.
          </p>
        </div>

        <CreatePostModal categorias={categorias} onPostCreated={handlePostCreated} />
      </div>

      {/* Barra de Filtros Generales */}
      <FeedFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        categorias={categorias}
      />

      {/* Lista de Publicaciones */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="py-16 text-center space-y-4 rounded-3xl border border-dashed border-border bg-card/50 p-8">
            <div className="mx-auto w-12 h-12 rounded-full bg-brand-primary/10 flex items-center justify-center">
              <FileText className="size-6 text-brand-primary" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="font-bold text-lg text-foreground">
                No se encontraron publicaciones
              </h3>
              <p className="text-xs text-muted-foreground">
                {searchQuery || selectedCategory
                  ? 'Prueba a cambiar tus filtros de búsqueda o seleccionar otra categoría.'
                  : 'Aún no hay publicaciones creadas. ¡Sé el primero en compartir algo en el campus!'}
              </p>
            </div>

            {(searchQuery || selectedCategory) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(undefined);
                }}
                className="gap-2 rounded-xl text-xs"
              >
                <RefreshCw className="size-3.5" />
                Limpiar Filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>Mostrando {filteredPosts.length} publicaciones</span>
            </div>
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={currentUserId}
                puedeModerar={puedeModerar}
                onPostDeleted={handlePostDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
