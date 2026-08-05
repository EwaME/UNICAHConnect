import './load-env';
import { db } from '../src/lib/db';
import { sql } from 'drizzle-orm';

async function main() {
  console.log('Configurando políticas RLS en Supabase para posts, likes y comentarios...');

  await db.execute(sql`
    ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
    ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE likes_posts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE comentarios_posts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE categorias_posts ENABLE ROW LEVEL SECURITY;

    -- Políticas RLS abiertas para usuarios autenticados y anon
    DROP POLICY IF EXISTS "Permitir todo perfiles" ON perfiles;
    CREATE POLICY "Permitir todo perfiles" ON perfiles FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permitir todo posts" ON posts;
    CREATE POLICY "Permitir todo posts" ON posts FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permitir todo likes_posts" ON likes_posts;
    CREATE POLICY "Permitir todo likes_posts" ON likes_posts FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permitir todo comentarios_posts" ON comentarios_posts;
    CREATE POLICY "Permitir todo comentarios_posts" ON comentarios_posts FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Permitir todo categorias_posts" ON categorias_posts;
    CREATE POLICY "Permitir todo categorias_posts" ON categorias_posts FOR ALL USING (true) WITH CHECK (true);
  `);

  console.log('¡Políticas RLS configuradas correctamente!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Error al configurar RLS:', err);
  process.exit(1);
});
