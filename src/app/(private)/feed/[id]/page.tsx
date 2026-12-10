import Link from 'next/link';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getPostById } from '@/lib/actions/posts';
import { listarComentariosQuery } from '@/lib/db/queries/posts';
import { PostCard } from '@/components/feed/PostCard';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import { CommentSection } from '@/components/feed/CommentSection';
import { Button } from '@/components/ui/button';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const postRes = await getPostById(id);
  if (!postRes.success || !postRes.data) {
    return { title: 'Publicación no encontrada | UNICAH Connect' };
  }
  return {
    title: `${postRes.data.titulo ?? 'Publicación'} | UNICAH Connect`,
    description: postRes.data.contenido.substring(0, 120),
  };
}

export default async function FeedDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [postRes, comments, permisos] = await Promise.all([
    getPostById(id),
    listarComentariosQuery(id),
    user ? getUserPermissions(user.id) : new Set<string>(),
  ]);

  if (!postRes.success || !postRes.data) {
    return (
      <div className="py-16 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
          <FileQuestion className="size-6 text-destructive" />
        </div>
        <h2 className="text-xl font-bold">Publicación no encontrada</h2>
        <p className="text-sm text-muted-foreground">
          La publicación que buscas no existe o ha sido eliminada.
        </p>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/feed">
            <ArrowLeft className="mr-2 size-4" /> Volver al feed
          </Link>
        </Button>
      </div>
    );
  }

  const post = postRes.data;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Botón de Regresar */}
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-2 rounded-xl text-xs text-muted-foreground hover:text-foreground"
        >
          <Link href="/feed">
            <ArrowLeft className="size-4" /> Volver al feed
          </Link>
        </Button>
      </div>

      {/* Tarjeta Detallada de la Publicación */}
      <PostCard
        post={post}
        currentUserId={user?.id}
        puedeModerar={can(permisos, 'publicaciones.deactivate')}
      />

      {/* Sección de Comentarios */}
      <CommentSection
        postId={post.id}
        initialComments={comments}
        currentUserId={user?.id}
      />
    </div>
  );
}
