import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarDenunciasPendientes, listarRecursosPendientes } from '@/lib/db/queries/moderacion';
import { ModeracionClient } from './moderacion-client';

export const metadata = { title: 'Moderación — Admin UNICAH Connect' };

export default async function ModeracionPage() {
  const { permissions } = await requirePagePermission('moderacion.view');
  const [denuncias, recursos] = await Promise.all([listarDenunciasPendientes(), listarRecursosPendientes()]);

  return (
    <ModeracionClient
      denuncias={denuncias}
      recursos={recursos}
      puedeEditar={permissions.has('moderacion.edit')}
    />
  );
}
