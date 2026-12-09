import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarUsuarios, contarUsuarios } from '@/lib/db/queries/perfiles';
import { esRolUsuario } from '@/lib/rbac/roles';
import { UsuariosClient } from './usuarios-client';

export const metadata = { title: 'Usuarios — Admin UNICAH Connect' };

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string }>;
}) {
  const { userId } = await requirePagePermission('usuarios.view');

  const { q, rol } = await searchParams;

  const [usuarios, total] = await Promise.all([
    listarUsuarios(q, esRolUsuario(rol) ? rol : undefined),
    contarUsuarios(),
  ]);

  return (
    <UsuariosClient
      usuarios={usuarios}
      total={total}
      busqueda={q ?? ''}
      rolFiltro={rol ?? ''}
      currentUserId={userId}
    />
  );
}
