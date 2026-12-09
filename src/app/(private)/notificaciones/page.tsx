import { redirect } from 'next/navigation';
import { getActiveUser } from '@/lib/auth/session';
import { listarNotificaciones } from '@/lib/db/queries/notificaciones';
import { NotificacionesClient } from './notificaciones-client';

export const metadata = { title: 'Notificaciones — UNICAH Connect' };

export default async function NotificacionesPage() {
  const user = await getActiveUser();
  if (!user) redirect('/login');

  const items = await listarNotificaciones(user.id);
  return (
    <NotificacionesClient
      items={items.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() }))}
    />
  );
}
