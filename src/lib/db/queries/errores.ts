import { desc, lt } from 'drizzle-orm';
import { db } from '@/lib/db';
import { erroresApp } from '@/lib/db/schema';

export async function listarErrores(limite = 100) {
  return db.select().from(erroresApp).orderBy(desc(erroresApp.createdAt)).limit(limite);
}

export async function purgarErroresAntiguos(dias = 30) {
  const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  await db.delete(erroresApp).where(lt(erroresApp.createdAt, limite));
}
