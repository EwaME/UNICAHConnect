'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, MessageSquare, Trash2, Share2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format-date';
import { toggleLikeAction, deletePostAction } from '@/lib/actions/posts';
import type { Post } from '@/types/post';
import { toast } from 'sonner';
import { ReportButton } from '@/components/moderacion/ReportButton';

interface PostCardProps {
  post: Post;
  currentUserId?: string;
  /** Tiene `publicaciones.deactivate`: puede retirar publicaciones ajenas. */
  puedeModerar?: boolean;
  /** Si no se pasa, al borrar se vuelve a /feed (vista de detalle). */
  onPostDeleted?: (postId: string) => void;
}

export function PostCard({ post, currentUserId, puedeModerar, onPostDeleted }: PostCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleting] = useTransition();
  const [hasLiked, setHasLiked] = useState(Boolean(post.hasLiked));
  const [likesCount, setLikesCount] = useState(post.likesCount);

  const isOwner = currentUserId === post.autorId;

  function handleDelete() {
    if (!confirm('¿Borrar esta publicación? Dejará de ser visible para todos.')) return;

    startDeleting(async () => {
      const res = await deletePostAction(post.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success('Publicación borrada');
      if (onPostDeleted) onPostDeleted(post.id);
      else router.push('/feed');
    });
  }

  const autorNombre = post.autor
    ? `${post.autor.nombres} ${post.autor.apellidos}`.trim()
    : 'Usuario UNICAH';

  const initials = autorNombre
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const fechaFormateada = formatRelativeTime(post.createdAt);

  function handleLike() {
    if (!currentUserId) {
      toast.error('Debes iniciar sesión para reaccionar');
      return;
    }

    const previousLiked = hasLiked;
    const previousCount = likesCount;

    setHasLiked(!previousLiked);
    setLikesCount(previousLiked ? previousCount - 1 : previousCount + 1);

    startTransition(async () => {
      const res = await toggleLikeAction(post.id);
      if (!res.success) {
        setHasLiked(previousLiked);
        setLikesCount(previousCount);
        toast.error(res.error || 'No se pudo procesar la reacción');
      } else if (res.data) {
        setHasLiked(res.data.liked);
        setLikesCount(res.data.likesCount);
      }
    });
  }

  function handleShare() {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/feed/${post.id}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url);
        toast.success('Enlace copiado al portapapeles');
      }
    }
  }

  return (
    <Card className="overflow-hidden transition-all duration-200 hover:shadow-md border-border/80 bg-card rounded-2xl">
      <CardHeader className="p-5 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="size-11 border border-border">
              <AvatarImage src={post.autor?.avatarUrl ?? undefined} alt={autorNombre} />
              <AvatarFallback className="bg-brand-primary text-white font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground hover:underline cursor-pointer text-sm">
                  {autorNombre}
                </span>
                {post.categoria && (
                  <Badge
                    variant="secondary"
                    className="bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20 text-[11px] font-medium rounded-md px-2 py-0.5"
                  >
                    {post.categoria.nombre}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                {post.autor?.carrera && (
                  <span>{post.autor.carrera} • </span>
                )}
                <span>{fechaFormateada}</span>
              </p>
            </div>
          </div>

          {currentUserId && !isOwner && <ReportButton tipo="publicacion" objetoId={post.id} compacto />}
          {(isOwner || puedeModerar) && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 size-8 transition-colors rounded-lg"
              title="Eliminar publicación"
              aria-label="Eliminar publicación"
            >
              {isDeleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-3">
        {post.titulo && (
          <h3 className="text-base font-bold text-foreground tracking-tight">
            {post.titulo}
          </h3>
        )}

        <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
          {post.contenido}
        </p>

        {post.imagenUrl && (
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-muted/30 max-h-[400px]">
            <img
              src={post.imagenUrl}
              alt={post.titulo ?? 'Imagen de publicación'}
              className="w-full object-cover max-h-[400px]"
              loading="lazy"
            />
          </div>
        )}
      </CardContent>

      <CardFooter className="px-5 py-3 border-t bg-muted/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Botón de Like */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isPending}
            aria-pressed={hasLiked}
            aria-label={`Me gusta, ${likesCount}`}
            className={`gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
              hasLiked
                ? 'text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Heart
              className={`size-4 transition-transform active:scale-125 ${
                hasLiked ? 'fill-rose-600 text-rose-600' : ''
              }`}
            />
            <span>{likesCount}</span>
          </Button>

          {/* Botón de Comentarios */}
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Link href={`/feed/${post.id}`}>
              <MessageSquare className="size-4 text-brand-primary" />
              <span>{post.commentsCount} comentarios</span>
            </Link>
          </Button>
        </div>

        {/* Botón de Compartir */}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleShare}
          className="size-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
          title="Copiar enlace"
        >
          <Share2 className="size-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
