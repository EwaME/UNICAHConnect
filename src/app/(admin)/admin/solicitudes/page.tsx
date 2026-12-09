import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { can } from '@/lib/rbac/get-user-permissions';
import { listarSolicitudes } from '@/lib/db/queries/solicitudes';
import { SolicitudesClient } from './solicitudes-client';

export const metadata = { title: 'Solicitudes de acceso — Admin UNICAH Connect' };

export default async function SolicitudesPage() {
  const { permissions } = await requirePagePermission('solicitudes.view');
  const solicitudes = await listarSolicitudes();

  return (
    <SolicitudesClient
      puedeEditar={can(permissions, 'solicitudes.edit')}
      solicitudes={solicitudes.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        revisadoEn: s.revisadoEn?.toISOString() ?? null,
      }))}
    />
  );
}
