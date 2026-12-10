import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DOCUMENTOS_LEGALES, SLUGS_LEGALES, type SlugLegal } from '@/config/legal';

type Props = { params: Promise<{ doc: string }> };

const esSlug = (s: string): s is SlugLegal => Object.hasOwn(DOCUMENTOS_LEGALES, s);

export function generateStaticParams() {
  return SLUGS_LEGALES.map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  return { title: esSlug(doc) ? `${DOCUMENTOS_LEGALES[doc].titulo} — UNICAH Connect` : 'UNICAH Connect' };
}

export default async function LegalPage({ params }: Props) {
  const { doc } = await params;
  if (!esSlug(doc)) notFound();
  const documento = DOCUMENTOS_LEGALES[doc];

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">{documento.titulo}</h1>
        <p className="text-muted-foreground">{documento.resumen}</p>
      </header>
      {documento.secciones.map((s) => (
        <section key={s.titulo} className="space-y-1">
          <h2 className="text-lg font-semibold">{s.titulo}</h2>
          <p className="leading-relaxed text-foreground/90">{s.texto}</p>
        </section>
      ))}
      <nav aria-label="Otros documentos" className="flex flex-wrap gap-4 border-t pt-4 text-sm">
        {SLUGS_LEGALES.filter((s) => s !== doc).map((s) => (
          <Link key={s} href={`/legal/${s}`} className="underline">
            {DOCUMENTOS_LEGALES[s].titulo}
          </Link>
        ))}
      </nav>
    </article>
  );
}
