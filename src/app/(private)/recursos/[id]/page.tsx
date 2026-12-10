import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Calendar, MapPin, ShieldCheck, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import { getResourceById, getResourceCategories } from '@/lib/db/queries/resources';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { Badge } from '@/components/ui/badge';
import { ResourcePreview } from '@/components/resources/ResourcePreview';
import { DeactivateResourceButton } from '@/components/resources/DeactivateResourceButton';
import { ReportButton } from '@/components/moderacion/ReportButton';
import { asignaturaLabel } from '@/components/resources/ResourceCard';
import { FORMATOS_RECURSO } from '@/lib/helpers/formato-recurso';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const recurso = await getResourceById(id);
  return { title: recurso?.title ?? 'Recurso' };
}

export default async function RecursoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recurso = await getResourceById(id);
  if (!recurso || !recurso.activo) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const permisos = user ? await getUserPermissions(user.id) : new Set<string>();
  const esPropietario = user?.id === recurso.uploadedBy;
  const puedeModificar = esPropietario || can(permisos, 'recursos.deactivate');
  if (recurso.estadoModeracion !== 'aprobado' && !esPropietario && !can(permisos, 'moderacion.view')) notFound();

  const [autor, categorias] = await Promise.all([
    getPerfilById(recurso.uploadedBy),
    getResourceCategories(),
  ]);
  const categoria = categorias.find((c) => c.id === recurso.categoryId);
  const asignatura = asignaturaLabel(recurso);

  const fecha = new Date(recurso.createdAt).toLocaleDateString('es-HN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {recurso.formato && <Badge variant="secondary">{FORMATOS_RECURSO[recurso.formato]}</Badge>}
            {categoria && <Badge variant="secondary">{categoria.name}</Badge>}
            {asignatura && <Badge variant="outline">{asignatura}</Badge>}
            {recurso.carreraNombre && <Badge variant="outline">{recurso.carreraNombre}</Badge>}
          </div>
          <h1 className="text-2xl font-bold">{recurso.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {autor && (
              <span className="flex items-center gap-1.5">
                <User className="size-4" />
                {autor.nombres} {autor.apellidos}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="size-4" />
              {fecha}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" />
              {recurso.campusNombre ?? 'Todos los campus'}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          {user && !esPropietario && <ReportButton tipo="recurso" objetoId={id} />}
          {puedeModificar && <DeactivateResourceButton resourceId={id} />}
        </div>
      </div>

      {recurso.estadoModeracion !== 'aprobado' && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {recurso.estadoModeracion === 'pendiente'
            ? 'Este recurso espera la revisión de un moderador. Solo tú y los moderadores pueden verlo.'
            : `Este recurso fue rechazado${recurso.motivoRechazo ? `: ${recurso.motivoRechazo}` : '.'}`}
        </p>
      )}

      {recurso.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{recurso.description}</p>}

      <ResourcePreview recurso={recurso} />

      {recurso.declaracionAutoria && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" />
          Quien lo publicó declaró ser autor del material o tener permiso para compartirlo.
        </p>
      )}
    </div>
  );
}
