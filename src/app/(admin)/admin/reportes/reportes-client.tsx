'use client';

import { Users, FileText, Calendar, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

type Resumen = {
  totalUsuarios: number;
  totalPublicaciones: number;
  totalEventos: number;
  eventosProximos: number;
  totalRecursos: number;
  totalDescargas: number;
};

type ReportesClientProps = {
  resumen: Resumen;
  usuariosPorRol: { rol: string; total: number }[];
  publicacionesPorCategoria: { categoria: string | null; total: number }[];
  recursosMasDescargados: { id: string; titulo: string; descargas: number }[];
  eventosConMasInscritos: { id: string; titulo: string; inscritos: number }[];
};

const ROL_LABEL: Record<string, string> = {
  estudiante: 'Estudiante',
  docente: 'Docente',
  admin: 'Administrador',
};

export function ReportesClient({
  resumen,
  usuariosPorRol,
  publicacionesPorCategoria,
  recursosMasDescargados,
  eventosConMasInscritos,
}: ReportesClientProps) {
  const CONTADORES = [
    { label: 'Usuarios', valor: resumen.totalUsuarios, icon: Users },
    { label: 'Publicaciones', valor: resumen.totalPublicaciones, icon: FileText },
    { label: 'Eventos', valor: resumen.totalEventos, icon: Calendar },
    { label: 'Recursos', valor: resumen.totalRecursos, icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <p className="text-sm text-muted-foreground">Estadisticas agregadas de la plataforma, solo lectura.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {CONTADORES.map((c) => (
          <Card key={c.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
              <c.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{c.valor}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Usuarios por rol</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rol</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usuariosPorRol.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="py-8 text-center text-muted-foreground">
                        Sin datos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    usuariosPorRol.map((r) => (
                      <TableRow key={r.rol}>
                        <TableCell>
                          <Badge variant="secondary">{ROL_LABEL[r.rol] ?? r.rol}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">{r.total}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Publicaciones por categoria</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {publicacionesPorCategoria.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="py-8 text-center text-muted-foreground">
                        Sin datos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    publicacionesPorCategoria.map((c) => (
                      <TableRow key={c.categoria ?? 'sin-categoria'}>
                        <TableCell>{c.categoria ?? 'Sin categoria'}</TableCell>
                        <TableCell className="text-right font-medium">{c.total}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Recursos mas descargados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recurso</TableHead>
                    <TableHead className="text-right">Descargas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recursosMasDescargados.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="py-8 text-center text-muted-foreground">
                        Aun no hay recursos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    recursosMasDescargados.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="max-w-60 truncate">{r.titulo}</TableCell>
                        <TableCell className="text-right font-medium">{r.descargas}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Eventos con mas inscritos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Evento</TableHead>
                    <TableHead className="text-right">Inscritos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventosConMasInscritos.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="py-8 text-center text-muted-foreground">
                        Aun no hay eventos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    eventosConMasInscritos.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="max-w-60 truncate">{e.titulo}</TableCell>
                        <TableCell className="text-right font-medium">{e.inscritos}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
