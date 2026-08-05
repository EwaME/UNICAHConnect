import type { Metadata } from 'next';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { EventForm } from '@/components/events/EventForm';

export const metadata: Metadata = { title: 'Crear evento' };

export default async function NuevoEventoPage() {
  await requirePagePermission('eventos.create');

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Crear evento</h1>
      <EventForm />
    </div>
  );
}
