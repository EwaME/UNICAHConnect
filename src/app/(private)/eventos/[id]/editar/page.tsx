import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { getEventById } from '@/lib/db/queries/events';
import { EventForm } from '@/components/events/EventForm';

export const metadata: Metadata = { title: 'Editar evento' };

export default async function EditarEventoPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission('eventos.edit');

  const { id } = await params;
  const evento = await getEventById(id);
  if (!evento) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Editar evento</h1>
      <EventForm evento={evento} />
    </div>
  );
}
