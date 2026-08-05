import './load-env';
import { db } from '../src/lib/db';
import { sql } from 'drizzle-orm';

async function main() {
  console.log('Creando tablas físicas de publicaciones en Supabase PostgreSQL...');

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS categorias_posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      nombre TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      descripcion TEXT,
      activo BOOLEAN DEFAULT true NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      autor_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
      titulo TEXT,
      contenido TEXT NOT NULL,
      imagen_url TEXT,
      categoria_id UUID REFERENCES categorias_posts(id) ON DELETE SET NULL,
      borrado BOOLEAN DEFAULT false NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS likes_posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      usuario_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS comentarios_posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      autor_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
      contenido TEXT NOT NULL,
      borrado BOOLEAN DEFAULT false NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
    );
  `);

  await db.execute(sql`
    INSERT INTO categorias_posts (nombre, slug, descripcion)
    VALUES
      ('Anuncios Generales', 'anuncios-generales', 'Información general para todo el campus UNICAH'),
      ('Dudas Académicas', 'dudas-academicas', 'Consultas sobre asignaturas, catedráticos y trámites'),
      ('Proyectos y Tareas', 'proyectos-tareas', 'Colaboración y grupos de trabajo universitario'),
      ('Eventos', 'eventos', 'Actividades, conferencias y talleres del campus'),
      ('Recursos Compartidos', 'recursos-compartidos', 'Material didáctico y guías de estudio')
    ON CONFLICT (slug) DO NOTHING;
  `);

  console.log('¡Tablas creadas y seed completado exitosamente en Supabase PostgreSQL!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Error al crear las tablas:', err);
  process.exit(1);
});
