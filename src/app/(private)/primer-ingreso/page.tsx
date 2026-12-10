import Link from 'next/link';
import { getActiveUser } from '@/lib/auth/session';
import { getPosts, getCategoriesAction } from '@/lib/actions/posts';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import { PostCard } from '@/components/feed/PostCard';

export const metadata = { title: 'Primer ingreso — UNICAH Connect' };

// Guía general (RF-15). Los trámites concretos cambian por campus: se enlaza a los canales
// oficiales en vez de copiar datos que pueden quedar desactualizados.
const GUIA = [
  {
    pregunta: '¿Qué hago la primera semana?',
    respuesta:
      'Revisa tu horario, ubica tus aulas y conoce a tus compañeros. En Chats tienes una sala por asignatura para preguntar dudas de cada clase.',
  },
  {
    pregunta: '¿Dónde consigo material de estudio?',
    respuesta: 'En Recursos hay guías y videos compartidos por otros estudiantes, ordenados por carrera y asignatura.',
  },
  {
    pregunta: '¿Y si una materia se me complica?',
    respuesta: 'En Tutorías puedes buscar un tutor por asignatura y pedirle una sesión con fecha y lugar.',
  },
  {
    pregunta: '¿Dónde hago trámites (matrícula, pagos, constancias)?',
    respuesta:
      'Los trámites oficiales se hacen con Registro y las oficinas de tu campus. Aquí puedes preguntar a otros estudiantes cómo les fue, pero la información oficial la da la universidad.',
  },
];

export default async function PrimerIngresoPage() {
  const user = await getActiveUser();
  const [categoriasRes, permisos] = await Promise.all([
    getCategoriesAction(),
    user ? getUserPermissions(user.id) : new Set<string>(),
  ]);
  const categoria = categoriasRes.data.find((c) => c.slug === 'primer-ingreso');
  const postsRes = categoria ? await getPosts({ categoriaId: categoria.id }) : null;
  const posts = postsRes?.data ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Primer ingreso</h1>
        <p className="text-muted-foreground">Lo básico para empezar tu vida en la UNICAH, contado por estudiantes.</p>
      </div>

      <section aria-labelledby="titulo-guia" className="space-y-3">
        <h2 id="titulo-guia" className="text-lg font-semibold">
          Preguntas frecuentes
        </h2>
        {GUIA.map((g) => (
          <details key={g.pregunta} className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer font-medium">{g.pregunta}</summary>
            <p className="mt-2 text-sm text-muted-foreground">{g.respuesta}</p>
          </details>
        ))}
      </section>

      <section aria-labelledby="titulo-experiencias" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="titulo-experiencias" className="text-lg font-semibold">
            Consejos de la comunidad
          </h2>
          <Link href="/feed" className="text-sm underline">
            Publicar en el feed
          </Link>
        </div>
        {posts.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            Aún no hay publicaciones de primer ingreso. Comparte la tuya en el feed con la categoría “Primer ingreso”.
          </p>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={user?.id}
              puedeModerar={can(permisos, 'publicaciones.deactivate')}
            />
          ))
        )}
      </section>
    </div>
  );
}
