import 'server-only';
import { and, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../index';
import {
  denuncias,
  posts,
  comentariosPosts,
  resources,
  tutores,
  perfiles,
  mensajesChat,
  type TipoDenuncia,
  type EstadoDenuncia,
  type EstadoModeracion,
} from '../schema';

export type ObjetoDenunciable = { autorId: string; resumen: string; url: string };

const recortar = (texto: string) => (texto.length > 140 ? `${texto.slice(0, 140)}…` : texto);

/** Datos del contenido si existe y sigue visible; null si no se puede denunciar. */
export async function obtenerObjetoDenunciable(
  tipo: TipoDenuncia,
  id: string
): Promise<ObjetoDenunciable | null> {
  switch (tipo) {
    case 'publicacion': {
      const [p] = await db.select().from(posts).where(and(eq(posts.id, id), eq(posts.borrado, false)));
      return p && { autorId: p.autorId, resumen: recortar(p.titulo ?? p.contenido), url: `/feed/${p.id}` };
    }
    case 'comentario': {
      const [c] = await db
        .select()
        .from(comentariosPosts)
        .where(and(eq(comentariosPosts.id, id), eq(comentariosPosts.borrado, false)));
      return c && { autorId: c.autorId, resumen: recortar(c.contenido), url: `/feed/${c.postId}` };
    }
    case 'recurso': {
      const [r] = await db.select().from(resources).where(and(eq(resources.id, id), eq(resources.activo, true)));
      return r && { autorId: r.uploadedBy, resumen: recortar(r.title), url: `/recursos/${r.id}` };
    }
    case 'perfil': {
      const [t] = await db
        .select({ id: tutores.id, nombres: perfiles.nombres, apellidos: perfiles.apellidos })
        .from(tutores)
        .innerJoin(perfiles, eq(perfiles.id, tutores.id))
        .where(and(eq(tutores.id, id), eq(tutores.activo, true)));
      return t && { autorId: t.id, resumen: `Perfil de tutor: ${t.nombres} ${t.apellidos}`, url: `/tutorias/${t.id}` };
    }
    case 'mensaje': {
      const [m] = await db
        .select()
        .from(mensajesChat)
        .where(and(eq(mensajesChat.id, id), eq(mensajesChat.borrado, false)));
      return m && { autorId: m.autorId, resumen: recortar(m.contenido), url: `/chats/${m.asignaturaId}` };
    }
  }
}

/** Oculta el contenido denunciado (borrado lógico, nunca DELETE). */
export async function retirarObjeto(tipo: TipoDenuncia, id: string): Promise<void> {
  const ahora = new Date();
  switch (tipo) {
    case 'publicacion':
      await db.update(posts).set({ borrado: true, updatedAt: ahora }).where(eq(posts.id, id));
      return;
    case 'comentario':
      await db.update(comentariosPosts).set({ borrado: true, updatedAt: ahora }).where(eq(comentariosPosts.id, id));
      return;
    case 'recurso':
      await db.update(resources).set({ activo: false, updatedAt: ahora }).where(eq(resources.id, id));
      return;
    case 'perfil':
      await db.update(tutores).set({ activo: false, updatedAt: ahora }).where(eq(tutores.id, id));
      return;
    case 'mensaje':
      await db.update(mensajesChat).set({ borrado: true }).where(eq(mensajesChat.id, id));
      return;
  }
}

export async function crearDenuncia(data: typeof denuncias.$inferInsert) {
  const [row] = await db.insert(denuncias).values(data).returning();
  return row;
}

export async function getDenunciaById(id: string) {
  const [row] = await db.select().from(denuncias).where(eq(denuncias.id, id));
  return row ?? null;
}

const denunciante = alias(perfiles, 'denunciante');

export async function listarDenunciasPendientes() {
  return db
    .select({
      id: denuncias.id,
      tipo: denuncias.tipo,
      objetoId: denuncias.objetoId,
      resumen: denuncias.resumen,
      url: denuncias.url,
      motivo: denuncias.motivo,
      createdAt: denuncias.createdAt,
      denuncianteNombre: denunciante.nombres,
      denuncianteApellido: denunciante.apellidos,
    })
    .from(denuncias)
    .leftJoin(denunciante, eq(denunciante.id, denuncias.denuncianteId))
    .where(eq(denuncias.estado, 'pendiente'))
    .orderBy(desc(denuncias.createdAt))
    .limit(200);
}

export type DenunciaPendiente = Awaited<ReturnType<typeof listarDenunciasPendientes>>[number];

/** Cierra todas las denuncias pendientes del mismo contenido (si se retira, ya no aplican). */
export async function cerrarDenuncias(
  tipo: TipoDenuncia,
  objetoId: string,
  estado: Exclude<EstadoDenuncia, 'pendiente'>,
  resolucion: string,
  revisadaPor: string
) {
  return db
    .update(denuncias)
    .set({ estado, resolucion, revisadaPor, revisadaEn: new Date() })
    .where(and(eq(denuncias.tipo, tipo), eq(denuncias.objetoId, objetoId), eq(denuncias.estado, 'pendiente')))
    .returning({ denuncianteId: denuncias.denuncianteId });
}

export async function listarRecursosPendientes() {
  return db
    .select({
      id: resources.id,
      title: resources.title,
      tipo: resources.tipo,
      createdAt: resources.createdAt,
      autorNombres: perfiles.nombres,
      autorApellidos: perfiles.apellidos,
    })
    .from(resources)
    .leftJoin(perfiles, eq(perfiles.id, resources.uploadedBy))
    .where(and(eq(resources.estadoModeracion, 'pendiente'), eq(resources.activo, true)))
    .orderBy(resources.createdAt)
    .limit(200);
}

export type RecursoPendiente = Awaited<ReturnType<typeof listarRecursosPendientes>>[number];

export async function moderarRecurso(id: string, estado: EstadoModeracion, motivoRechazo: string | null) {
  const [row] = await db
    .update(resources)
    .set({ estadoModeracion: estado, motivoRechazo, updatedAt: new Date() })
    .where(eq(resources.id, id))
    .returning();
  return row ?? null;
}
