'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, UploadCloud, File as FileIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { recursoSchema, validarArchivoRecurso, type RecursoInput } from '@/lib/validations/recursos';
import { subirRecursoAction } from '@/app/(private)/recursos/actions';
import type { ResourceCategory } from '@/lib/db/queries/resources';

type Props = { categorias: ResourceCategory[] };

export function ResourceUploadForm({ categorias }: Props) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RecursoInput>({
    resolver: zodResolver(recursoSchema),
    defaultValues: { title: '', description: '', subject: '', categoryId: '' },
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;

    const error = validarArchivoRecurso(selected);
    if (error) {
      setFileError(error);
      setFile(null);
      return;
    }

    setFileError(null);
    setFile(selected);
  }

  async function onSubmit(data: RecursoInput) {
    if (!file) {
      setFileError('Selecciona un archivo para subir');
      return;
    }

    setUploading(true);
    const fd = new FormData();
    fd.append('title', data.title);
    fd.append('description', data.description ?? '');
    fd.append('subject', data.subject ?? '');
    fd.append('categoryId', data.categoryId ?? '');
    fd.append('file', file);

    const result = await subirRecursoAction(fd);
    setUploading(false);

    if (result.success) {
      toast.success('Recurso subido correctamente');
      router.push(`/recursos/${result.data.id}`);
      router.refresh();
    } else {
      toast.error(result.error ?? 'Error al subir el recurso');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-1.5">
        <Label>Archivo *</Label>
        {file ? (
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm">
              <FileIcon className="size-5 text-muted-foreground" />
              <span className="truncate">{file.name}</span>
              <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="text-muted-foreground hover:text-destructive"
              aria-label="Quitar archivo"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-sm text-muted-foreground hover:bg-muted"
          >
            <UploadCloud className="size-6" />
            PDF, Word, PowerPoint, Excel o imagen — máx. 20MB
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/jpeg,image/png"
          className="hidden"
          onChange={handleFileChange}
        />
        {fileError && <p className="text-xs text-destructive">{fileError}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" {...register('title')} aria-invalid={!!errors.title} />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" rows={4} {...register('description')} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="subject">Materia</Label>
          <Input id="subject" placeholder="Ej. Cálculo I" {...register('subject')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Categoría *</Label>
          <Select onValueChange={(v) => setValue('categoryId', v)}>
            <SelectTrigger id="categoryId" aria-invalid={!!errors.categoryId}>
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              {categorias.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.categoryId && <p className="text-xs text-destructive">{errors.categoryId.message}</p>}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={uploading}>
          {uploading && <Loader2 className="mr-2 size-4 animate-spin" />}
          {uploading ? 'Subiendo...' : 'Subir recurso'}
        </Button>
      </div>
    </form>
  );
}
