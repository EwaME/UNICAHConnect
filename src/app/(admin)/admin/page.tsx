import type { Metadata } from 'next';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  FileText,
  Flag,
  GraduationCap,
  UserPlus,
  Users,
} from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { can } from '@/lib/rbac/get-user-permissions';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { ROL_LABEL } from '@/lib/rbac/roles';
import { getPublicacionesPorCategoria, getRecursosMasDescargados } from '@/lib/db/queries/dashboard';
import * as panel from '@/lib/db/queries/dashboard-panel';
import { BarrasPanel, KpiGrid, ListaPanel, PendientesPanel, type Kpi, type Pendiente } from '@/components/admin/dashboard-widgets';
import { ColumnasChart } from '@/components/admin/columnas-chart';

export const metadata: Metadata = { title: 'Dashboard — Admin UNICAH Connect' };

const ZONA = 'America/Tegucigalpa';
const fechaCorta = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', timeZone: ZONA });
const fechaHora = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: ZONA });
const fechaLarga = new Intl.DateTimeFormat('es-HN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA });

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
    altas,
    categorias,
    denuncias,
    porAprobar,
    proximos,
    topRecursos,
    nuevosUsuarios,
    auditoria,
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
    si(ver.publicaciones, () => panel.getActividadSemanal()),
    si(ver.usuarios, () => panel.getUsuariosNuevosPorMes()),
    si(ver.publicaciones, getPublicacionesPorCategoria),
    si(ver.moderacion, () => panel.getDenunciasRecientes()),
    si(ver.moderacion, () => panel.getRecursosPorAprobar()),
    si(ver.eventos, () => panel.getProximosEventos()),
    si(ver.recursos, () => getRecursosMasDescargados()),
    si(ver.usuarios, () => panel.getUsuariosRecientes()),
    si(ver.auditorias, () => panel.getAuditoriaReciente()),
  ]);

  const pendientes: Pendiente[] = [];
  if (nDenuncias !== null) pendientes.push({ label: 'Denuncias sin revisar', total: nDenuncias, href: '/admin/moderacion', icon: Flag });
  if (nPorAprobar !== null) pendientes.push({ label: 'Recursos por aprobar', total: nPorAprobar, href: '/admin/moderacion', icon: BookOpen });
  if (nSolicitudes !== null) pendientes.push({ label: 'Solicitudes de acceso', total: nSolicitudes, href: '/admin/solicitudes', icon: UserPlus });
  if (nErrores !== null) pendientes.push({ label: 'Errores en las últimas 24 h', total: nErrores, href: '/admin/errores', icon: AlertTriangle });

  const kpis: Kpi[] = [];
  if (usuarios) kpis.push({ label: 'Usuarios', valor: usuarios.total, detalle: `+${usuarios.nuevos} en 30 días`, href: '/admin/usuarios', icon: Users });
  if (publicaciones) kpis.push({ label: 'Publicaciones', valor: publicaciones.total, detalle: `+${publicaciones.nuevas} en 30 días`, href: '/admin/publicaciones', icon: FileText });
  if (eventos) kpis.push({ label: 'Eventos próximos', valor: eventos.proximos, detalle: `${eventos.inscripciones} inscripciones en total`, href: '/admin/eventos', icon: Calendar });
  if (recursos) kpis.push({ label: 'Recursos', valor: recursos.total, detalle: `${recursos.descargas} descargas`, href: '/admin/recursos', icon: BookOpen });
  if (tutorias) {
    kpis.push({
      label: 'Tutorías completadas',
      valor: tutorias.completadas,
      detalle: `${tutorias.tutores} tutores${tutorias.promedio ? ` · ${tutorias.promedio} de 5` : ''}`,
      href: '/admin/reportes',
      icon: GraduationCap,
    });
  }

  const rol = perfil?.rol ?? 'estudiante';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Hola, {perfil?.nombres.split(' ')[0] ?? 'bienvenido'}</h1>
          <p className="text-sm text-muted-foreground">
            {rol === 'admin' ? 'Resumen general de la plataforma' : 'Resumen de las áreas que administras'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">{ROL_LABEL[rol]}</span>
          <span className="first-letter:uppercase">{fechaLarga.format(new Date())}</span>
        </div>
      </header>

      {pendientes.length > 0 && <PendientesPanel items={pendientes} />}
      {kpis.length > 0 && <KpiGrid items={kpis} />}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {actividad && <ColumnasChart titulo="Actividad por semana" unidad="publicaciones y comentarios" datos={actividad} />}
        {altas && <ColumnasChart titulo="Usuarios nuevos por mes" unidad="usuarios" datos={altas} />}

        {denuncias && (
          <ListaPanel
            titulo="Denuncias pendientes"
            href="/admin/moderacion"
            vacio="No hay denuncias pendientes."
            filas={denuncias.map((d) => ({ id: d.id, titulo: d.resumen, detalle: d.motivo, extra: fechaCorta.format(d.createdAt) }))}
          />
        )}
        {porAprobar && (
          <ListaPanel
            titulo="Recursos esperando aprobación"
            href="/admin/moderacion"
            vacio="No hay recursos por aprobar."
            filas={porAprobar.map((r) => ({ id: r.id, titulo: r.titulo, detalle: `${r.nombres} ${r.apellidos}`, extra: fechaCorta.format(r.createdAt) }))}
          />
        )}

        {proximos && (
          <ListaPanel
            titulo="Próximos eventos"
            href="/admin/eventos"
            vacio="No hay eventos programados."
            filas={proximos.map((e) => ({
              id: e.id,
              titulo: e.titulo,
              detalle: fechaHora.format(e.inicio),
              extra: e.cupo ? `${e.inscritos}/${e.cupo} inscritos` : `${e.inscritos} inscritos`,
            }))}
          />
        )}
        {categorias && (
          <BarrasPanel
            titulo="Publicaciones por categoría"
            unidad="publicaciones"
            datos={categorias.map((c) => ({ etiqueta: c.categoria, valor: c.total }))}
          />
        )}
        {topRecursos && (
          <BarrasPanel
            titulo="Recursos más descargados"
            unidad="descargas"
            datos={topRecursos.map((r) => ({ etiqueta: r.titulo, valor: r.descargas }))}
          />
        )}
        {nuevosUsuarios && (
          <ListaPanel
            titulo="Usuarios recientes"
            href="/admin/usuarios"
            vacio="Aún no hay usuarios."
            filas={nuevosUsuarios.map((u) => ({ id: u.id, titulo: `${u.nombres} ${u.apellidos}`, detalle: u.carrera ?? undefined, extra: fechaCorta.format(u.createdAt) }))}
          />
        )}
        {auditoria && (
          <ListaPanel
            titulo="Actividad administrativa"
            href="/admin/auditorias"
            vacio="Sin movimientos registrados."
            filas={auditoria.map((a) => ({
              id: a.id,
              titulo: a.accion.charAt(0) + a.accion.slice(1).toLowerCase().replaceAll('_', ' '),
              detalle: [a.nombres && `${a.nombres} ${a.apellidos}`, a.entidad].filter(Boolean).join(' · '),
              extra: fechaCorta.format(a.createdAt),
            }))}
          />
        )}
      </div>
    </div>
  );
}
