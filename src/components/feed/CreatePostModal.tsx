'use client';

import { useState, useRef } from 'react';
import { Plus, Image as ImageIcon, Send, Loader2, Sparkles, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createClient } from '@/lib/supabase/client';
import { createPostAction } from '@/lib/actions/posts';
import type { Category, Post } from '@/types/post';
import { toast } from 'sonner';

interface CreatePostModalProps {
  categorias?: Category[];
  onPostCreated?: (newPost: Post) => void;
  triggerButton?: React.ReactNode;
}

export function CreatePostModal({
  categorias = [],
  onPostCreated,
  triggerButton,
}: CreatePostModalProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');

  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [categoriaId, setCategoriaId] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP, GIF)');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('La imagen debe pesar menos de 10MB');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  }

  function handleRemoveImage() {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleOpenChange(val: boolean) {
    if (!val) {
      handleRemoveImage();
      setTitulo('');
      setContenido('');
      setCategoriaId('');
    }
    setOpen(val);
  }

  async function uploadImageToStorage(file: File): Promise<string | null> {
    const supabase = createClient();
    const ext = file.type.split('/')[1] || 'png';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

    setUploadStatus('Subiendo imagen al bucket publicaciones...');

    // Try client-side upload to 'publicaciones' bucket
    const { data, error } = await supabase.storage
      .from('publicaciones')
      .upload(fileName, file, { cacheControl: '3600', upsert: true });

    if (error) {
      console.warn('Error uploading to client storage, trying fallback:', error.message);
      return null;
    }

    const { data: urlData } = supabase.storage.from('publicaciones').getPublicUrl(fileName);
    return urlData?.publicUrl ?? null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contenido.trim() || contenido.trim().length < 5) {
      toast.error('El contenido debe tener al menos 5 caracteres');
      return;
    }

    setIsSubmitting(true);
    setUploadStatus('Guardando publicación...');

    try {
      let finalImageUrl: string | undefined = undefined;

      if (selectedFile) {
        const uploadedUrl = await uploadImageToStorage(selectedFile);
        if (uploadedUrl) {
          finalImageUrl = uploadedUrl;
        }
      }

      const formData = new FormData();
      formData.append('titulo', titulo.trim());
      formData.append('contenido', contenido.trim());
      formData.append('categoriaId', categoriaId);

      if (finalImageUrl) {
        formData.append('imagenUrlDirecta', finalImageUrl);
      } else if (selectedFile) {
        formData.append('imagen', selectedFile);
      }

      const res = await createPostAction(formData);

      if (res.success && res.data) {
        toast.success('¡Publicación creada exitosamente!');
        if (onPostCreated) {
          onPostCreated(res.data);
        }
        handleOpenChange(false);
      } else {
        toast.error(res.error || 'No se pudo guardar la publicación en la base de datos');
      }
    } catch (err: any) {
      console.error('Error al enviar formulario:', err);
      toast.error('Error inesperado al publicar');
    } finally {
      setIsSubmitting(false);
      setUploadStatus('');
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {triggerButton ?? (
          <Button className="bg-brand-primary hover:bg-brand-primary/90 text-white gap-2 font-semibold shadow-md rounded-xl transition-all">
            <Plus className="size-5" />
            <span>Crear Publicación</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] rounded-2xl p-6">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Sparkles className="size-5 text-brand-primary" />
            Nueva Publicación
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Comparte anuncios, consultas académicas o eventos para todo el campus de UNICAH.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Título opcional */}
          <div className="space-y-1.5">
            <Label htmlFor="titulo" className="text-xs font-medium">
              Título (Opcional)
            </Label>
            <Input
              id="titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Consulta sobre examen de Programación..."
              className="rounded-xl border-border/80 focus-visible:ring-brand-primary"
              disabled={isSubmitting}
            />
          </div>

          {/* Categoría */}
          {categorias.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="categoriaId" className="text-xs font-medium">
                Categoría
              </Label>
              <Select
                value={categoriaId}
                onValueChange={setCategoriaId}
                disabled={isSubmitting}
              >
                <SelectTrigger className="rounded-xl border-border/80">
                  <SelectValue placeholder="Selecciona una categoría..." />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {categorias.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Contenido principal */}
          <div className="space-y-1.5">
            <Label htmlFor="contenido" className="text-xs font-medium">
              Contenido <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="contenido"
              rows={4}
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              placeholder="Escribe tu mensaje para la comunidad universitaria..."
              className="rounded-xl border-border/80 resize-none focus-visible:ring-brand-primary"
              disabled={isSubmitting}
            />
          </div>

          {/* Subida de Imagen desde Archivo Local al Bucket publicaciones */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Adjuntar Imagen (Bucket publicaciones)</Label>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              id="local-image-upload-pub"
              disabled={isSubmitting}
            />

            {!previewUrl ? (
              <label
                htmlFor="local-image-upload-pub"
                className="flex items-center justify-center gap-2 border-2 border-dashed border-border hover:border-brand-primary/60 p-4 rounded-xl cursor-pointer bg-muted/20 hover:bg-muted/40 transition-all text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <ImageIcon className="size-4 text-brand-primary" />
                <span>Haz clic para seleccionar una imagen desde tu dispositivo (max 10MB)</span>
              </label>
            ) : (
              <div className="relative overflow-hidden rounded-xl border border-border max-h-48 group">
                <img
                  src={previewUrl}
                  alt="Vista previa"
                  className="w-full max-h-48 object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={handleRemoveImage}
                  disabled={isSubmitting}
                  className="absolute top-2 right-2 size-7 rounded-full shadow-md"
                  title="Quitar imagen"
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}
          </div>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !contenido.trim()}
              className="bg-brand-primary hover:bg-brand-primary/90 text-white gap-2 rounded-xl px-5 font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{uploadStatus || 'Publicando...'}</span>
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  <span>Publicar</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
