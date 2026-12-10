'use server';

import { redirect } from 'next/navigation';
import { getActiveUser } from '@/lib/auth/session';
import { aceptarNormas } from '@/lib/db/queries/perfiles';
import { logAudit } from '@/lib/audit/log-audit';

export async function aceptarNormasAction(formData: FormData) {
  const user = await getActiveUser();
  if (!user) redirect('/login');
  // El checkbox es obligatorio en el formulario; se revisa también aquí.
  if (formData.get('acepto') !== 'on') redirect('/aceptar-normas?error=1');

  await aceptarNormas(user.id);
  await logAudit(user.id, 'ACEPTAR_NORMAS', 'perfiles', user.id, {
    despues: { documentos: ['normas', 'privacidad', 'derechos-autor'] },
  });
  redirect('/dashboard');
}
