import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { logoutAction } from '@/app/(admin)/logout-action';

export const metadata: Metadata = { title: 'Cuenta suspendida — UNICAH Connect' };

export default function CuentaSuspendidaPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Tu cuenta está suspendida</h1>
      <p className="max-w-sm text-muted-foreground">
        Si crees que es un error, comunícate con la administración de la plataforma.
      </p>
      <form action={logoutAction}>
        <Button type="submit">Cerrar sesión</Button>
      </form>
    </main>
  );
}
