import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { db } from '../index';
import { auditorias, perfiles } from '../schema';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

export async function contarAuditorias() {
  return db.$count(auditorias);
}

export async function listarAuditorias(pagina = 1) {
  return db
    .select({
      id: auditorias.id,
      accion: auditorias.accion,
      tabla: auditorias.tabla,
      registroId: auditorias.registroId,
      entidad: auditorias.entidad,
      antes: auditorias.antes,
      despues: auditorias.despues,
      createdAt: auditorias.createdAt,
      usuarioNombres: perfiles.nombres,
      usuarioApellidos: perfiles.apellidos,
    })
    .from(auditorias)
    .leftJoin(perfiles, eq(auditorias.usuarioId, perfiles.id))
    .orderBy(desc(auditorias.createdAt))
    .limit(POR_PAGINA)
    .offset(desplazamiento(pagina));
}
