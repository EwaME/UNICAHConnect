import type { Metadata } from 'next';
import { Users, FileText, Calendar, BookOpen } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PublicacionesPorCategoriaChart, ActividadSemanaChart } from '@/components/admin/dashboard-charts';
import { getResumenGeneral, getPublicacionesPorCategoria, getActividadUltimos7Dias } from '@/lib/db/queries/dashboard';

export const metadata: Metadata = { title: 'Dashboard — Admin UNICAH Connect' };

export default async function AdminDashboardPage() {
  await requirePagePermission('dashboard.view');

  const [resumen, publicacionesPorCategoria, actividad7Dias] = await Promise.all([
    getResumenGeneral(),
    getPublicacionesPorCategoria(),
    getActividadUltimos7Dias(),
  ]);

  const CONTADORES = [
    { label: 'Usuarios', valor: resumen.totalUsuarios, icon: Users },
    { label: 'Publicaciones', valor: resumen.totalPublicaciones, icon: FileText },
    { label: 'Eventos', valor: resumen.totalEventos, sub: `${resumen.eventosProximos} proximos`, icon: Calendar },
    { label: 'Recursos', valor: resumen.totalRecursos, sub: `${resumen.totalDescargas} descargas`, icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {CONTADORES.map((c) => (
          <Card key={c.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
              <c.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{c.valor}</p>
              {c.sub && <p className="text-xs text-muted-foreground">{c.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PublicacionesPorCategoriaChart data={publicacionesPorCategoria} />
        <ActividadSemanaChart data={actividad7Dias} />
      </div>
    </div>
  );
}
