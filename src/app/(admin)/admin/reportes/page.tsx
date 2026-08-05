import type { Metadata } from 'next';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import {
  getResumenGeneral,
  getUsuariosPorRol,
  getPublicacionesPorCategoria,
  getRecursosMasDescargados,
  getEventosConMasInscritos,
} from '@/lib/db/queries/dashboard';
import { ReportesClient } from './reportes-client';

export const metadata: Metadata = { title: 'Reportes — Admin UNICAH Connect' };

export default async function ReportesPage() {
  await requirePagePermission('reportes.view');

  const [resumen, usuariosPorRol, publicacionesPorCategoria, recursosMasDescargados, eventosConMasInscritos] =
    await Promise.all([
      getResumenGeneral(),
      getUsuariosPorRol(),
      getPublicacionesPorCategoria(),
      getRecursosMasDescargados(),
      getEventosConMasInscritos(),
    ]);

  return (
    <ReportesClient
      resumen={resumen}
      usuariosPorRol={usuariosPorRol}
      publicacionesPorCategoria={publicacionesPorCategoria}
      recursosMasDescargados={recursosMasDescargados}
      eventosConMasInscritos={eventosConMasInscritos}
    />
  );
}
