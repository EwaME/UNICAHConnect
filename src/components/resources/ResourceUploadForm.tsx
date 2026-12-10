'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, UploadCloud, File as FileIcon, X, Link2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subirConProgreso, type ResultadoSubida } from '@/lib/storage/subir-con-progreso';
import { recursoFormSchema, type RecursoFormInput } from '@/lib/validations/recursos';
import {
  DESTINOS_SUBIDA,
  destinoPorTipo,
  formatearTamano,
  mensajeExcesoTamano,
  validarArchivo,
  type DestinoSubida,
} from '@/lib/validations/archivos';
import { parsearEnlaceVideo, PROVEEDOR_LABEL } from '@/lib/helpers/enlace-video';
import {
  crearRecursoEnlaceAction,
  solicitarSubidaRecursoAction,
  subirRecursoAction,
} from '@/app/(private)/recursos/actions';
import type { ResourceCategory } from '@/lib/db/queries/resources';
import type { AsignaturaConCarreras } from '@/lib/db/queries/catalogos';

type Opcion = { id: string; nombre: string };

type Props = {
  categorias: ResourceCategory[];
  campus: Opcion[];
  carreras: Opcion[];
  asignaturas: AsignaturaConCarreras[];
  /** Campus elegido en el selector (RF-03); '' = todos. */
  campusPorDefecto: string;
  videosHabilitados: boolean;
};

type Etapa = 'idle' | 'preparando' | 'subiendo' | 'registrando';

const TEXTO_ETAPA: Record<Etapa, string> = {
  idle: 'Publicar recurso',
  preparando: 'Preparando...',
  subiendo: 'Subiendo archivo...',
  registrando: 'Guardando...',
};

const MENSAJE_VIDEO_SIN_SUBIDA =
  'La subida de videos está desactivada en este momento. Puedes compartirlo como enlace de YouTube o Google Drive.';

function mensajeErrorSubida(resultado: Exclude<ResultadoSubida, { ok: true }>, destino: DestinoSubida, archivo: File) {
  if (resultado.motivo === 'tamano') {
    return `${mensajeExcesoTamano(destino, archivo.size)} Si el archivo cumple el límite, el servidor de archivos aún no acepta este tamaño: avisa al administrador.`;
  }
  if (resultado.motivo === 'red') return 'Se perdió la conexión durante la subida. Revisa tu internet e intenta de nuevo.';
  return 'No se pudo subir el archivo. Intenta de nuevo.';
}

// Radix Select no admite value="" en sus items.
const NINGUNO = 'ninguno';

function validarArchivoSeleccionado(archivo: File, videosHabilitados: boolean): string | null {
  const destino = destinoPorTipo(archivo.type);
  if (destino === 'video' && !videosHabilitados) return MENSAJE_VIDEO_SIN_SUBIDA;
  return validarArchivo(destino, archivo);
}

export function ResourceUploadForm({
  categorias,
  campus,
  carreras,
  asignaturas,
  campusPorDefecto,
  videosHabilitados,
}: Props) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>('idle');
  const uploading = etapa !== 'idle';
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progreso, setProgreso] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<RecursoFormInput>({
    resolver: zodResolver(recursoFormSchema),
    defaultValues: {
      modo: 'archivo',
      title: '',
      description: '',
      categoryId: '',
      campusId: campusPorDefecto,
      carreraId: '',
      asignaturaId: '',
      enlaceUrl: '',
      declaracionAutoria: false,
    },
  });

  const modo = useWatch({ control, name: 'modo' });
  const carreraId = useWatch({ control, name: 'carreraId' });
  const enlaceUrl = useWatch({ control, name: 'enlaceUrl' });
  const enlace = modo === 'enlace' && enlaceUrl ? parsearEnlaceVideo(enlaceUrl) : null;

  const asignaturasDisponibles = carreraId
    ? asignaturas.filter((a) => a.esComun || a.carreras.some((c) => c.id === carreraId))
    : asignaturas;

  // Una subida de cientos de MB tarda; avisa antes de cerrar o recargar la pagina.
  useEffect(() => {
    if (etapa !== 'subiendo') return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [etapa]);

  function cambiarModo(nuevo: RecursoFormInput['modo']) {
    setValue('modo', nuevo);
    setFileError(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;

    const error = validarArchivoSeleccionado(selected, videosHabilitados);
    if (error) {
      setFileError(error);
      setFile(null);
      e.target.value = '';
      return;
    }

    setFileError(null);
    setFile(selected);
  }

  async function subirAStorage(archivo: File) {
    const destino = destinoPorTipo(archivo.type);
    setEtapa('preparando');
    const firmada = await solicitarSubidaRecursoAction({
      destino,
      nombre: archivo.name,
      tipo: archivo.type,
      tamano: archivo.size,
    });
    if (!firmada.success) return { ok: false as const, error: firmada.error };

    setProgreso(0);
    setEtapa('subiendo');
    const { path, signedUrl } = firmada.data;
    const resultado = await subirConProgreso(signedUrl, archivo, setProgreso);
    if (!resultado.ok) {
      console.error('Error al subir a Storage:', resultado);
      return { ok: false as const, error: mensajeErrorSubida(resultado, destino, archivo) };
    }
    return { ok: true as const, destino, path };
  }

  async function publicar(data: RecursoFormInput) {
    if (data.modo === 'enlace') return crearRecursoEnlaceAction(data);

    if (!file) {
      setFileError('Selecciona un archivo para subir');
      return null;
    }
    const subida = await subirAStorage(file);
    if (!subida.ok) {
      setFileError(subida.error);
      return { success: false as const, error: subida.error };
    }
    setEtapa('registrando');
    return subirRecursoAction({ ...data, destino: subida.destino, path: subida.path });
  }

  async function onSubmit(data: RecursoFormInput) {
    try {
      setEtapa('registrando');
      const result = await publicar(data);
      if (!result) return;
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success('Recurso publicado correctamente');
      router.push(`/recursos/${result.data.id}`);
      router.refresh();
    } finally {
      setEtapa('idle');
    }
  }

  const formatos = [
    `${DESTINOS_SUBIDA.recurso.formatos} — máx. ${formatearTamano(DESTINOS_SUBIDA.recurso.maxBytes)}`,
    ...(videosHabilitados
      ? [`Videos ${DESTINOS_SUBIDA.video.formatos.replace('video ', '')} — máx. ${formatearTamano(DESTINOS_SUBIDA.video.maxBytes)}`]
      : []),
  ];
  const accept = videosHabilitados
    ? `${DESTINOS_SUBIDA.recurso.accept},${DESTINOS_SUBIDA.video.accept}`
    : DESTINOS_SUBIDA.recurso.accept;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {modo === 'archivo' ? (
        <div className="space-y-1.5">
          <Label>Archivo *</Label>
          {file ? (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <FileIcon className="size-5 shrink-0 text-muted-foreground" />
                <span className="truncate">{file.name}</span>
                <span className="shrink-0 text-muted-foreground">({formatearTamano(file.size)})</span>
              </div>
              <button
                type="button"
                disabled={uploading}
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
              className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground hover:bg-muted"
            >
              <UploadCloud className="size-6" />
              <span className="font-medium text-foreground">Selecciona un documento o un video</span>
              {formatos.map((linea) => (
                <span key={linea} className="text-xs">
                  {linea}
                </span>
              ))}
            </button>
          )}
          {etapa === 'subiendo' && (
            <div className="space-y-1">
              <div
                role="progressbar"
                aria-label="Progreso de la subida"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progreso}
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div className="h-full bg-primary transition-all" style={{ width: `${progreso}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                Subiendo… {progreso}%{file ? ` de ${formatearTamano(file.size)}` : ''}. No cierres esta página.
              </p>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept={accept} className="hidden" onChange={handleFileChange} />
          {fileError && (
            <p role="alert" className="text-xs text-destructive">
              {fileError}
            </p>
          )}
          {!file && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => cambiarModo('enlace')}
              className="flex items-center gap-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              <Link2 className="size-3.5" />
              ¿El video ya está en YouTube o Google Drive? Comparte el enlace
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => cambiarModo('archivo')}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Volver a subir un archivo
          </button>
          <Label htmlFor="enlaceUrl">Enlace del video *</Label>
          <div className="relative">
            <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="enlaceUrl"
              type="url"
              inputMode="url"
              placeholder="https://www.youtube.com/watch?v=... o https://drive.google.com/file/d/..."
              className="pl-9"
              {...register('enlaceUrl')}
              aria-invalid={!!errors.enlaceUrl}
            />
          </div>
          {errors.enlaceUrl ? (
            <p className="text-xs text-destructive">{errors.enlaceUrl.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              En Google Drive, comparte el archivo con “cualquier persona con el enlace”. En YouTube puede ser
              “no listado”.
            </p>
          )}
          {enlace && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Vista previa — {PROVEEDOR_LABEL[enlace.proveedor]}</p>
              <iframe
                src={enlace.embedUrl}
                title="Vista previa del video"
                className="aspect-video w-full rounded-lg border bg-black"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" {...register('title')} aria-invalid={!!errors.title} />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" rows={4} {...register('description')} />
        {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectOpcional
          control={control}
          name="campusId"
          label="Campus"
          vacio="Todos los campus"
          opciones={campus}
          error={errors.campusId?.message}
        />
        <SelectOpcional
          control={control}
          name="categoryId"
          label="Tipo de material"
          vacio="Sin especificar"
          opciones={categorias.map((c) => ({ id: c.id, nombre: c.name }))}
          error={errors.categoryId?.message}
        />
        <SelectOpcional
          control={control}
          name="carreraId"
          label="Carrera"
          vacio="Sin carrera"
          opciones={carreras}
          error={errors.carreraId?.message}
          onCambio={(nueva) => {
            const actual = asignaturas.find((a) => a.id === getValues('asignaturaId'));
            const compatible = !nueva || !actual || actual.esComun || actual.carreras.some((c) => c.id === nueva);
            if (!compatible) setValue('asignaturaId', '');
          }}
        />
        <SelectOpcional
          control={control}
          name="asignaturaId"
          label="Asignatura"
          vacio="Sin asignatura"
          opciones={asignaturasDisponibles.map((a) => ({ id: a.id, nombre: `${a.codigo} · ${a.nombre}` }))}
          error={errors.asignaturaId?.message}
        />
      </div>

      <div className="space-y-1.5 rounded-lg border p-3">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" {...register('declaracionAutoria')} />
          <span>
            Declaro que soy autor de este material o que tengo permiso para compartirlo, y que no infringe derechos de
            autor de terceros. *
          </span>
        </label>
        {errors.declaracionAutoria && (
          <p className="text-xs text-destructive">{errors.declaracionAutoria.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={uploading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={uploading}>
          {uploading && <Loader2 className="mr-2 size-4 animate-spin" />}
          {TEXTO_ETAPA[etapa]}
        </Button>
      </div>
    </form>
  );
}

type CampoOpcional = 'campusId' | 'categoryId' | 'carreraId' | 'asignaturaId';

function SelectOpcional({
  control,
  name,
  label,
  vacio,
  opciones,
  error,
  onCambio,
}: {
  control: Control<RecursoFormInput>;
  name: CampoOpcional;
  label: string;
  vacio: string;
  opciones: Opcion[];
  error?: string;
  onCambio?: (valor: string) => void;
}) {
  const id = `recurso-${name}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select
            value={field.value || NINGUNO}
            onValueChange={(v) => {
              const valor = v === NINGUNO ? '' : v;
              field.onChange(valor);
              onCambio?.(valor);
            }}
          >
            <SelectTrigger id={id} aria-invalid={!!error}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NINGUNO}>{vacio}</SelectItem>
              {opciones.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
