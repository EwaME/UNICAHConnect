import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { db } from '../index';
import { auditorias, perfiles } from '../schema';

export async function listarAuditorias(limite = 300) {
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
    .limit(limite);
}
