import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarCampus } from '@/lib/db/queries/catalogos';
import { CampusClient } from './campus-client';

export const metadata = { title: 'Campus — Admin UNICAH Connect' };

export default async function CampusPage() {
  const { permissions } = await requirePagePermission('campus.view');
  const campus = await listarCampus();

  return <CampusClient campus={campus} permissions={[...permissions]} />;
}
