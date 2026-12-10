import { redirect } from 'next/navigation';

// El inicio del portal es el feed; la ruta se conserva porque login, registro y avisos apuntan aquí.
export default function DashboardPage() {
  redirect('/feed');
}
