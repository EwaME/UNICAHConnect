import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { getSessionUser } from '@/lib/auth/session';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { listarCampus, type Campus } from '@/lib/db/queries/catalogos';
import { CAMPUS_TODOS } from '@/lib/validations/catalogos';

/**
 * RF-03: el campus que filtra el contenido vive en una cookie, no en el perfil. Asi el
 * usuario puede mirar otro campus sin cambiar el que tiene registrado.
 */
export const CAMPUS_COOKIE = 'campus_sel';

export type CampusSeleccion = {
  /** null = todos los campus (sin filtro). */
  campusId: string | null;
  /** Valor para el selector: id del campus o "todos". */
  valor: string;
  campus: Pick<Campus, 'id' | 'nombre'>[];
};

/**
 * Orden: cookie valida → campus del perfil → todos. Una cookie que apunta a un campus
 * desactivado o borrado se ignora.
 */
export const getCampusSeleccionado = cache(async (): Promise<CampusSeleccion> => {
  const [cookieStore, activos, { user }] = await Promise.all([cookies(), listarCampus(true), getSessionUser()]);
  const campus = activos.map(({ id, nombre }) => ({ id, nombre }));
  const guardado = cookieStore.get(CAMPUS_COOKIE)?.value;

  if (guardado === CAMPUS_TODOS) return { campusId: null, valor: CAMPUS_TODOS, campus };
  if (guardado && campus.some((c) => c.id === guardado)) return { campusId: guardado, valor: guardado, campus };

  const perfil = user ? await getPerfilById(user.id) : null;
  const delPerfil = perfil ? campus.find((c) => c.nombre === perfil.campus) : undefined;
  if (delPerfil) return { campusId: delPerfil.id, valor: delPerfil.id, campus };

  return { campusId: null, valor: CAMPUS_TODOS, campus };
});
