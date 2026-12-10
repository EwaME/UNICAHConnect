import { desc, lt } from 'drizzle-orm';
import { db } from '@/lib/db';
import { erroresApp } from '@/lib/db/schema';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

export async function contarErrores() {
  return db.$count(erroresApp);
}

export async function listarErrores(pagina = 1) {
  return db
    .select()
    .from(erroresApp)
    .orderBy(desc(erroresApp.createdAt))
    .limit(POR_PAGINA)
    .offset(desplazamiento(pagina));
}

export async function purgarErroresAntiguos(dias = 30) {
  const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  await db.delete(erroresApp).where(lt(erroresApp.createdAt, limite));
}
