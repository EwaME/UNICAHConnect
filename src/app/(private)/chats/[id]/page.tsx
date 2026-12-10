import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getActiveUser } from '@/lib/auth/session';
import { getSala, listarMensajes } from '@/lib/db/queries/chats';
import { idSchema } from '@/lib/validations/moderacion';
import { ChatRoom } from '@/components/chats/ChatRoom';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const sala = idSchema.safeParse(id).success ? await getSala(id) : null;
  return { title: `${sala?.nombre ?? 'Chat'} — UNICAH Connect` };
}

export default async function SalaPage({ params }: Props) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const user = await getActiveUser();
  if (!user) redirect('/login');

  const sala = await getSala(id);
  if (!sala) notFound();
  const mensajes = await listarMensajes(id);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/chats" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Todas las salas
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{sala.nombre}</h1>
        <p className="font-mono text-xs text-muted-foreground">{sala.codigo}</p>
      </div>
      <ChatRoom asignaturaId={sala.id} mensajes={mensajes} currentUserId={user.id} />
    </div>
  );
}
