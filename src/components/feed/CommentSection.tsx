'use client';

import { useState } from 'react';
import { Send, MessageSquare, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRelativeTime } from '@/lib/format-date';
import { addCommentAction } from '@/lib/actions/posts';
import type { Comment } from '@/types/post';
import { toast } from 'sonner';
import { ReportButton } from '@/components/moderacion/ReportButton';

interface CommentSectionProps {
  postId: string;
  initialComments?: Comment[];
  currentUserId?: string;
}

export function CommentSection({
  postId,
  initialComments = [],
  currentUserId,
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    if (!currentUserId) {
      toast.error('Debes iniciar sesión para comentar');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await addCommentAction(postId, newCommentText.trim());
      if (res.success && res.data) {
        toast.success('Comentario publicado');
        setComments((prev) => [...prev, res.data!]);
        setNewCommentText('');
      } else {
        toast.error(res.error || 'Error al agregar el comentario');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error al agregar el comentario');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="rounded-2xl border border-border/80 shadow-sm bg-card">
      <CardHeader className="p-5 pb-3 border-b">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
          <MessageSquare className="size-4 text-brand-primary" />
          Comentarios ({comments.length})
        </CardTitle>
      </CardHeader>

      <CardContent className="p-5 space-y-6">
        {/* Formulario de Nuevo Comentario */}
        <form onSubmit={handleAddComment} className="space-y-3">
          <Textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder={
              currentUserId
                ? 'Escribe un comentario respetuoso...'
                : 'Inicia sesión para poder comentar'
            }
            disabled={!currentUserId || isSubmitting}
            rows={3}
            className="rounded-xl border-border/80 resize-none focus-visible:ring-brand-primary text-sm"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!currentUserId || !newCommentText.trim() || isSubmitting}
              className="bg-brand-primary hover:bg-brand-primary/90 text-white gap-2 rounded-xl text-xs font-semibold px-4"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Publicando...</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>Comentar</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Lista de Comentarios */}
        {comments.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <MessageSquare className="size-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm font-medium text-muted-foreground">
              Aún no hay comentarios en esta publicación.
            </p>
            <p className="text-xs text-muted-foreground">
              Sé el primero en iniciar la conversación.
            </p>
          </div>
        ) : (
          <div className="space-y-4 pt-2 divide-y divide-border/40">
            {comments.map((comment) => {
              const autorNombre = comment.autor
                ? `${comment.autor.nombres} ${comment.autor.apellidos}`.trim()
                : 'Usuario UNICAH';

              const initials = autorNombre
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              const fecha = formatRelativeTime(comment.createdAt);

              return (
                <div key={comment.id} className="pt-4 first:pt-0 flex items-start gap-3">
                  <Avatar className="size-8 border border-border mt-0.5">
                    <AvatarImage src={comment.autor?.avatarUrl ?? undefined} alt={autorNombre} />
                    <AvatarFallback className="bg-brand-primary/80 text-white text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1 bg-muted/30 p-3 rounded-xl border border-border/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {autorNombre}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        {fecha}
                        {currentUserId && currentUserId !== comment.autorId && (
                          <ReportButton tipo="comentario" objetoId={comment.id} compacto />
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-foreground/90 whitespace-pre-line leading-relaxed">
                      {comment.contenido}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
