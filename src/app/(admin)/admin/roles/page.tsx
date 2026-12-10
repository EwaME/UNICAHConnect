import { Check } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { PERMISSIONS } from '@/lib/rbac/permissions';
import { ROLES, ROLES_ORDEN, ROL_LABEL } from '@/lib/rbac/roles';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const metadata = { title: 'Roles y permisos — Admin UNICAH Connect' };

const tiene = (rol: (typeof ROLES_ORDEN)[number], slug: string) => {
  const permisos = ROLES[rol].permisos;
  return permisos === 'todos' || permisos.includes(slug);
};

// Solo lectura: los roles viven en src/lib/rbac/roles.ts y se aplican con `pnpm seed:rbac`.
// El rol de cada persona se cambia en Usuarios.
export default async function RolesPage() {
  await requirePagePermission('roles.view');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Roles y permisos</h1>
        <p className="text-sm text-muted-foreground">
          Qué puede hacer cada rol. Para cambiar el rol de una persona, ve a Usuarios.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLES_ORDEN.map((rol) => (
          <div key={rol} className="rounded-lg border bg-white p-4">
            <p className="font-semibold">{ROL_LABEL[rol]}</p>
            <p className="text-sm text-muted-foreground">{ROLES[rol].descripcion}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permiso</TableHead>
              {ROLES_ORDEN.map((rol) => (
                <TableHead key={rol} className="text-center">
                  {ROL_LABEL[rol]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {PERMISSIONS.map((p) => (
              <TableRow key={p.slug}>
                <TableCell className="text-sm">
                  {p.label}
                  <p className="font-mono text-xs text-muted-foreground">{p.slug}</p>
                </TableCell>
                {ROLES_ORDEN.map((rol) => (
                  <TableCell key={rol} className="text-center">
                    {tiene(rol, p.slug) ? (
                      <Check className="mx-auto size-4 text-green-600" aria-label="Sí" />
                    ) : (
                      <span className="text-muted-foreground" aria-label="No">
                        —
                      </span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
