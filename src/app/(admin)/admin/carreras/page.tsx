import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarCarreras } from '@/lib/db/queries/catalogos';
import { CarrerasClient } from './carreras-client';

export const metadata = { title: 'Carreras — Admin UNICAH Connect' };

export default async function CarrerasPage() {
  const { permissions } = await requirePagePermission('carreras.view');
  const carreras = await listarCarreras();

  return <CarrerasClient carreras={carreras} permissions={[...permissions]} />;
}
