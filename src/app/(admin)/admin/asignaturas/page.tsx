import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarAsignaturas, listarCarreras } from '@/lib/db/queries/catalogos';
import { catalogoIdSchema } from '@/lib/validations/catalogos';
import { AsignaturasClient } from './asignaturas-client';

export const metadata = { title: 'Asignaturas — Admin UNICAH Connect' };

export default async function AsignaturasPage({
  searchParams,
}: {
  searchParams: Promise<{ carrera?: string }>;
}) {
  const { permissions } = await requirePagePermission('asignaturas.view');
  const { carrera } = await searchParams;
  const carreraFiltro = catalogoIdSchema.safeParse(carrera).success ? carrera : undefined;

  const [asignaturas, carreras] = await Promise.all([
    listarAsignaturas({ carreraId: carreraFiltro }),
    listarCarreras(),
  ]);

  return (
    <AsignaturasClient
      asignaturas={asignaturas}
      carreras={carreras}
      carreraFiltro={carreraFiltro ?? ''}
      permissions={[...permissions]}
    />
  );
}
