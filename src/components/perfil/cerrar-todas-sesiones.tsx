'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';

export function CerrarTodasSesiones() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleCerrarTodas() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut({ scope: 'global' });
    setLoading(false);
    toast.success('Sesión cerrada en todos los dispositivos.');
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm text-muted-foreground">
        Cierra tu sesión en todos los dispositivos donde hayas iniciado sesión.
      </p>
      <Button
        variant="destructive"
        className="w-fit"
        onClick={handleCerrarTodas}
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="mr-2 size-4 animate-spin" />
        ) : (
          <ShieldAlert className="mr-2 size-4" />
        )}
        {loading ? 'Cerrando sesiones...' : 'Cerrar sesión en todos los dispositivos'}
      </Button>
    </div>
  );
}
