import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { Button } from '@/components/ui/button';
import { DOCUMENTOS_LEGALES, SLUGS_LEGALES } from '@/config/legal';
import { logoutAction } from '@/app/(admin)/logout-action';
import { aceptarNormasAction } from './actions';

export const metadata: Metadata = { title: 'Normas de la comunidad — UNICAH Connect' };

export default async function AceptarNormasPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { user, suspendido } = await getSessionUser();
  if (!user) redirect('/login');
  if (suspendido) redirect('/cuenta-suspendida');
  const perfil = await getPerfilById(user.id);
  if (perfil?.normasAceptadasAt) redirect('/dashboard');
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Antes de continuar</h1>
        <p className="text-muted-foreground">
          Para usar UNICAH Connect necesitas leer y aceptar estos documentos:
        </p>
      </div>
      <ul className="space-y-2">
        {SLUGS_LEGALES.map((slug) => (
          <li key={slug} className="rounded-lg border p-3">
            <Link href={`/legal/${slug}`} target="_blank" className="font-medium underline">
              {DOCUMENTOS_LEGALES[slug].titulo}
            </Link>
            <p className="text-sm text-muted-foreground">{DOCUMENTOS_LEGALES[slug].resumen}</p>
          </li>
        ))}
      </ul>
      <form action={aceptarNormasAction} className="space-y-4">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="acepto" required className="mt-1 size-4" />
          <span>Leí y acepto las normas de uso, el aviso de privacidad y las reglas de derechos de autor.</span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            Debes marcar la casilla para continuar.
          </p>
        )}
        <Button type="submit" className="w-full">
          Aceptar y continuar
        </Button>
      </form>
      <form action={logoutAction}>
        <Button type="submit" variant="ghost" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}
