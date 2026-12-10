import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Inbox, Send } from 'lucide-react';
import { getActiveUser } from '@/lib/auth/session';
import { getPerfilTutorPropio, listarSolicitudes, type SolicitudListado } from '@/lib/db/queries/tutorias';
import { SolicitudCard, type SolicitudVista } from '@/components/tutorias/solicitud-card';
import { formatFechaHora } from '@/lib/helpers/tutorias';

export const metadata: Metadata = { title: 'Mis solicitudes de tutoría' };

function aVista(s: SolicitudListado): SolicitudVista {
  return {
    id: s.id,
    tutorId: s.tutorId,
    asignatura: s.asignatura,
    fechaTexto: formatFechaHora(s.fechaPropuesta),
    lugar: s.lugar,
    nota: s.nota,
    estado: s.estado,
    motivo: s.motivo,
    otraParte: s.otraParte,
    valoracion: s.valoracion,
  };
}

function Vacio({ texto, children }: { texto: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
      <p className="text-sm text-muted-foreground">{texto}</p>
      {children}
    </div>
  );
}

export default async function SolicitudesTutoriaPage() {
  const user = await getActiveUser();
  if (!user) redirect('/login');

  const [enviadas, recibidas, perfilTutor] = await Promise.all([
    listarSolicitudes(user.id, 'estudiante'),
    listarSolicitudes(user.id, 'tutor'),
    getPerfilTutorPropio(user.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-2">
        <Link
          href="/tutorias"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary"
        >
          <ArrowLeft className="size-3.5" />
          Volver al directorio
        </Link>
        <h1 className="text-2xl font-semibold">Mis solicitudes</h1>
      </div>

      {(perfilTutor || recibidas.length > 0) && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Inbox className="size-5" /> Recibidas como tutor
          </h2>
          {recibidas.length === 0 ? (
            <Vacio texto="Aún no te han pedido tutorías. Te avisaremos cuando llegue una." />
          ) : (
            <div className="space-y-3">
              {recibidas.map((s) => (
                <SolicitudCard key={s.id} solicitud={aVista(s)} parte="tutor" />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Send className="size-5" /> Enviadas
        </h2>
        {enviadas.length === 0 ? (
          <Vacio texto="No has pedido ninguna tutoría todavía.">
            <Link href="/tutorias" className="text-sm font-medium text-brand-primary hover:underline">
              Buscar un tutor
            </Link>
          </Vacio>
        ) : (
          <div className="space-y-3">
            {enviadas.map((s) => (
              <SolicitudCard key={s.id} solicitud={aVista(s)} parte="estudiante" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
