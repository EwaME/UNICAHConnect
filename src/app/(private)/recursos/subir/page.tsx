import type { Metadata } from 'next';
import { getResourceCategories } from '@/lib/db/queries/resources';
import { listarAsignaturas, listarCarreras } from '@/lib/db/queries/catalogos';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';
import { ResourceUploadForm } from '@/components/resources/ResourceUploadForm';
import { subidaVideosHabilitada } from '@/lib/supabase/signed-upload';

export const metadata: Metadata = { title: 'Publicar recurso' };

// La sesion la exige el layout de (private).
export default async function SubirRecursoPage() {
  const [categorias, carreras, asignaturas, seleccion] = await Promise.all([
    getResourceCategories(),
    listarCarreras(true),
    listarAsignaturas({ soloActivas: true }),
    getCampusSeleccionado(),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Publicar recurso</h1>
        <p className="text-sm text-muted-foreground">
          Comparte apuntes, guías o videos con la comunidad. Clasificarlo bien ayuda a que otros lo encuentren.
        </p>
      </div>
      <ResourceUploadForm
        categorias={categorias}
        campus={seleccion.campus}
        carreras={carreras.map(({ id, nombre }) => ({ id, nombre }))}
        asignaturas={asignaturas}
        campusPorDefecto={seleccion.campusId ?? ''}
        videosHabilitados={subidaVideosHabilitada()}
      />
    </div>
  );
}
