import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getResourceCategories } from '@/lib/db/queries/resources';
import { ResourceUploadForm } from '@/components/resources/ResourceUploadForm';

export const metadata: Metadata = { title: 'Subir recurso' };

export default async function SubirRecursoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const categorias = await getResourceCategories();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Subir recurso</h1>
      <ResourceUploadForm categorias={categorias} />
    </div>
  );
}
