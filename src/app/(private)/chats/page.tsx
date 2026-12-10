import Link from 'next/link';
import { MessagesSquare, Search } from 'lucide-react';
import { listarSalas } from '@/lib/db/queries/chats';
import { Input } from '@/components/ui/input';

export const metadata = { title: 'Chats por asignatura — UNICAH Connect' };

export default async function ChatsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const salas = await listarSalas(q);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Chats por asignatura</h1>
        <p className="text-sm text-muted-foreground">
          Salas públicas para resolver dudas de cada clase. Lo que escribes lo ve toda la comunidad.
        </p>
      </div>

      <form className="relative max-w-md" role="search">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder="Buscar asignatura o código..." className="pl-9" aria-label="Buscar asignatura" />
      </form>

      {salas.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">No se encontraron asignaturas.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {salas.map((s) => (
            <li key={s.id}>
              <Link
                href={`/chats/${s.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted"
              >
                <MessagesSquare className="size-5 shrink-0 text-brand-primary" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.nombre}</p>
                  <p className="font-mono text-xs text-muted-foreground">{s.codigo}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
