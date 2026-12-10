import type { Metadata } from 'next';
import { AlertTriangle, BookOpen, Flag, UserPlus } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { can } from '@/lib/rbac/get-user-permissions';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { getPublicacionesPorCategoria } from '@/lib/db/queries/dashboard';
import * as panel from '@/lib/db/queries/dashboard-panel';
import {
  Atencion,
  Auditoria,
  Filas,
  KpiStrip,
  Panel,
  Proporciones,
  type Kpi,
  type Pendiente,
} from '@/components/admin/dashboard-widgets';
import { TendenciaChart } from '@/components/admin/tendencia-chart';

export const metadata: Metadata = { title: 'Dashboard — Admin UNICAH Connect' };

const ZONA = 'America/Tegucigalpa';
const fechaCorta = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', timeZone: ZONA });
const fechaHora = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: ZONA });

/** Solo consulta si el usuario tiene el permiso; asi nunca se cargan datos que no puede ver. */
function si<T>(permitido: boolean, consulta: () => Promise<T>): Promise<T | null> {
  return permitido ? consulta() : Promise.resolve(null);
}

export default async function AdminDashboardPage() {
  const { userId, permissions } = await requirePagePermission('dashboard.view');
  const puede = (slug: string) => can(permissions, slug);

  const ver = {
    moderacion: puede('moderacion.view'),
    solicitudes: puede('solicitudes.view'),
    errores: puede('errores.view'),
    usuarios: puede('usuarios.view'),
    publicaciones: puede('publicaciones.view'),
    eventos: puede('eventos.view'),
    recursos: puede('recursos.view'),
    reportes: puede('reportes.view'),
    auditorias: puede('auditorias.view'),
  };

  const [
    perfil,
    nDenuncias,
    nPorAprobar,
    nSolicitudes,
    nErrores,
    usuarios,
    publicaciones,
    eventos,
    recursos,
    tutorias,
    actividad,
    recientes,
    proximos,
    categorias,
    auditoria,
    altas,
  ] = await Promise.all([
    getPerfilById(userId),
    si(ver.moderacion, panel.contarDenunciasPendientes),
    si(ver.moderacion, panel.contarRecursosPorAprobar),
    si(ver.solicitudes, panel.contarSolicitudesAccesoPendientes),
    si(ver.errores, panel.contarErroresRecientes),
    si(ver.usuarios, panel.getKpiUsuarios),
    si(ver.publicaciones, panel.getKpiPublicaciones),
    si(ver.eventos, panel.getKpiEventos),
    si(ver.recursos, panel.getKpiRecursos),
    si(ver.reportes, panel.getKpiTutorias),
    si(ver.publicaciones, async () => {
      const [dia, semana, mes] = await Promise.all([
        panel.getActividad('dia'),
        panel.getActividad('semana'),
        panel.getActividad('mes'),
      ]);
      return { dia, semana, mes };
    }),
    si(ver.publicaciones, () => panel.getPublicacionesRecientes()),
    si(ver.eventos, () => panel.getProximosEventos(3)),
    si(ver.publicaciones, getPublicacionesPorCategoria),
    si(ver.auditorias, () => panel.getAuditoriaReciente(2)),
    si(ver.usuarios, panel.getUsuariosNuevosPorMes),
  ]);

  const kpis: Kpi[] = [];
  if (usuarios) {
    kpis.push({
      label: 'Usuarios',
      valor: usuarios.total,
      detalle: `${usuarios.nuevos} nuevos en 30 días`,
      href: '/admin/usuarios',
      serie: altas ?? undefined,
    });
  }
  if (publicaciones) {
    const { mes, mesAnterior } = publicaciones;
    kpis.push({
      label: 'Publicaciones del mes',
      valor: mes,
      cambio: mesAnterior ? Math.round(((mes - mesAnterior) / mesAnterior) * 100) : null,
      detalle: `vs. ${mesAnterior} el mes anterior`,
      href: '/admin/publicaciones',
    });
  }
  if (tutorias) {
    kpis.push({
      label: 'Tutorías completadas',
      valor: tutorias.completadas,
      detalle: tutorias.promedio ? `Valoración ${tutorias.promedio} de 5` : `${tutorias.tutores} tutores activos`,
      href: '/admin/reportes',
    });
  }
  if (recursos) {
    kpis.push({ label: 'Descargas', valor: recursos.descargas, detalle: `${recursos.total} recursos publicados`, href: '/admin/recursos' });
  }
  if (eventos) {
    kpis.push({ label: 'Eventos próximos', valor: eventos.proximos, detalle: `${eventos.inscripciones} inscripciones`, href: '/admin/eventos' });
  }

  const pendientes: Pendiente[] = [];
  if (nDenuncias !== null) pendientes.push({ label: 'Denuncias por revisar', total: nDenuncias, href: '/admin/moderacion', icon: Flag });
  if (nPorAprobar !== null) pendientes.push({ label: 'Recursos por aprobar', total: nPorAprobar, href: '/admin/moderacion', icon: BookOpen });
  if (nSolicitudes !== null) pendientes.push({ label: 'Solicitudes de acceso', total: nSolicitudes, href: '/admin/solicitudes', icon: UserPlus });
  if (nErrores !== null) pendientes.push({ label: 'Errores en las últimas 24 h', total: nErrores, href: '/admin/errores', icon: AlertTriangle });

  const totalCategorias = categorias?.reduce((a, c) => a + c.total, 0) ?? 0;
  const hayLateral = pendientes.length > 0 || totalCategorias > 0 || auditoria !== null;
  const nombre = perfil ? `${perfil.nombres.split(' ')[0]} ${perfil.apellidos.split(' ')[0]}` : 'bienvenido';

  return (
    <div className="-m-4 min-h-screen bg-background p-4 sm:-m-6 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Hola, {nombre}</h1>
          <p className="text-sm text-muted-foreground">
            {perfil?.rol === 'admin'
              ? 'Resumen general de la actividad de UNICAH Connect.'
              : 'Resumen de las áreas que tienes a cargo.'}
          </p>
        </header>

        {kpis.length > 0 && <KpiStrip items={kpis} />}

        <div className={hayLateral ? 'grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}>
          <div className="space-y-4">
            {actividad && <TendenciaChart series={actividad} />}
            <div className="grid gap-6 border-t pt-4 md:grid-cols-2">
              {recientes && (
                <Panel titulo="Publicaciones recientes" href="/admin/publicaciones">
                  <Filas
                    vacio="Aún no hay publicaciones."
                    filas={recientes.map((p) => ({
                      id: p.id,
                      avatar: `${p.nombres} ${p.apellidos}`,
                      titulo: p.titulo || p.contenido,
                      detalle: `${p.nombres.split(' ')[0]} · ${fechaCorta.format(p.createdAt)}`,
                    }))}
                  />
                </Panel>
              )}
              {proximos && (
                <div className="md:border-l md:pl-6">
                  <Panel titulo="Próximos eventos" href="/admin/eventos">
                    <Filas
                      vacio="No hay eventos programados."
                      filas={proximos.map((e) => ({
                        id: e.id,
                        titulo: e.titulo,
                        detalle: fechaHora.format(e.inicio),
                        extra: e.cupo ? `${e.inscritos}/${e.cupo}` : `${e.inscritos} inscritos`,
                        progreso: e.cupo ? (e.inscritos / e.cupo) * 100 : undefined,
                      }))}
                    />
                  </Panel>
                </div>
              )}
            </div>
          </div>

          {hayLateral && (
            <aside className="space-y-3 lg:border-l lg:pl-6">
              {pendientes.length > 0 && <Atencion items={pendientes} />}
              {categorias && totalCategorias > 0 && (
                <Proporciones
                  titulo="Publicaciones por categoría"
                  datos={categorias.slice(0, 3).map((c) => ({
                    etiqueta: c.categoria,
                    porcentaje: Math.round((c.total / totalCategorias) * 100),
                  }))}
                />
              )}
              {auditoria && (
                <Auditoria filas={auditoria.map((a) => ({ ...a, fecha: fechaHora.format(a.createdAt) }))} />
              )}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
