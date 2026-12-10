import { createClient } from '@/lib/supabase/server';
import { getPosts, getCategoriesAction } from '@/lib/actions/posts';
import { FeedViewClient } from '@/components/feed/FeedViewClient';
import { AccesosRapidos } from '@/components/feed/accesos-rapidos';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';

export const metadata = {
  title: 'Inicio | UNICAH Connect',
  description: 'Feed de publicaciones y novedades de la comunidad UNICAH Connect.',
};

export default async function FeedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [postsRes, categoriesRes, permisos, perfil] = await Promise.all([
    getPosts({}),
    getCategoriesAction(),
    user ? getUserPermissions(user.id) : new Set<string>(),
    user ? getPerfilById(user.id) : null,
  ]);

  const initialPosts = postsRes.success ? postsRes.data : [];
  const categorias = categoriesRes.success ? categoriesRes.data : [];

  return (
    <div className="space-y-5">
      {user && perfil && <AccesosRapidos rol={perfil.rol} userId={user.id} nombre={perfil.nombres.split(' ')[0]} />}
      <FeedViewClient
        initialPosts={initialPosts}
        categorias={categorias}
        currentUserId={user?.id}
        puedeModerar={can(permisos, 'publicaciones.deactivate')}
      />
    </div>
  );
}
