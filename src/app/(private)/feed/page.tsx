import { createClient } from '@/lib/supabase/server';
import { getPosts, getCategoriesAction } from '@/lib/actions/posts';
import { FeedViewClient } from '@/components/feed/FeedViewClient';

export const metadata = {
  title: 'Feed & Publicaciones | UNICAH Connect',
  description: 'Feed de publicaciones y novedades de la comunidad UNICAH Connect.',
};

export default async function FeedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [postsRes, categoriesRes] = await Promise.all([
    getPosts({}),
    getCategoriesAction(),
  ]);

  const initialPosts = postsRes.success ? postsRes.data : [];
  const categorias = categoriesRes.success ? categoriesRes.data : [];

  return (
    <FeedViewClient
      initialPosts={initialPosts}
      categorias={categorias}
      currentUserId={user?.id}
    />
  );
}
