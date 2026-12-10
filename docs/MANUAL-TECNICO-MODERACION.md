# Manual técnico — Moderación, administración y comunidad

Módulos de la Persona D del plan del proyecto: borrado de publicaciones, denuncias (RF-10), moderación (RF-11), páginas del panel, suspensión con motivo (RF-12), documentos legales, chats por asignatura (RF-08), y consejos, experiencias y primer ingreso (RF-14 y RF-15).

El uso desde la interfaz está en [MANUAL-USUARIO.md](MANUAL-USUARIO.md); las reglas generales, en [RULES.md](../RULES.md).

## 1. Mapa de archivos

| Archivo | Contenido |
|---|---|
| `src/lib/db/schema/moderacion.ts` | Tablas `denuncias` y `mensajes_chat` |
| `src/lib/db/schema/resources.ts` | Columnas `estado_moderacion` y `motivo_rechazo` |
| `src/lib/db/schema/usuarios.ts` | Columna `normas_aceptadas_at` |
| `drizzle/migrations/0011_moderacion_chats_normas.sql` | Migración de todo lo anterior, más RLS, Realtime y categorías nuevas |
| `src/lib/db/queries/moderacion.ts` | Contenido denunciable, retiro, cola de denuncias y recursos pendientes |
| `src/lib/db/queries/chats.ts` | Salas y mensajes |
| `src/lib/db/queries/auditorias.ts` | Listado de auditoría |
| `src/lib/validations/moderacion.ts` | Zod: motivo, denuncia, mensaje de chat |
| `src/lib/actions/denuncias.ts` | `crearDenunciaAction` (cualquier usuario activo) |
| `src/components/moderacion/` | `MotivoDialog` (pide motivo) y `ReportButton` (botón Denunciar) |
| `src/components/chats/ChatRoom.tsx` | Sala con Realtime |
| `src/app/(admin)/admin/moderacion/` | Cola de moderación |
| `src/app/(admin)/admin/{publicaciones,recursos,eventos,roles,auditorias}/` | Páginas del panel |
| `src/app/(private)/chats/` | Lista de salas y sala |
| `src/app/(private)/primer-ingreso/` | Guía y publicaciones de primer ingreso |
| `src/app/(marketing)/legal/[doc]/` | Normas, privacidad y derechos de autor |
| `src/app/aceptar-normas/` | Pantalla obligatoria de aceptación |
| `src/config/legal.ts` | Texto de los documentos legales |

## 2. Migración

`0011_moderacion_chats_normas.sql` hace, además de crear tablas y columnas:

- Marca **todos los recursos existentes como aprobados**; solo los nuevos entran como `pendiente`.
- CHECKs de `tipo` y `estado` en `denuncias`, y de `estado_moderacion` en `resources`.
- Índice único parcial: un usuario no puede tener dos denuncias pendientes del mismo contenido.
- `denuncias`: RLS sin políticas (solo el servidor la lee).
- `mensajes_chat`: RLS con una sola política `SELECT` para `authenticated` (mensajes no borrados) y la tabla agregada a la publicación `supabase_realtime`. Escribir sigue pasando por el servidor.
- Siembra las categorías `consejos`, `experiencias` y `primer-ingreso` en `categorias_posts`.

Después de aplicarla, correr `pnpm seed:rbac` para crear los permisos `moderacion.view` y `moderacion.edit` y dárselos al moderador.

## 3. Permisos

| Acción | Permiso |
|---|---|
| Borrar una publicación propia | Ninguno (ser el autor) |
| Borrar una publicación ajena desde el feed | `publicaciones.deactivate` |
| Denunciar | Ninguno (usuario activo, no el autor) |
| Ver la cola de moderación | `moderacion.view` |
| Retirar contenido, descartar denuncias, aprobar o rechazar recursos | `moderacion.edit` |
| Retirar o restaurar en `/admin/publicaciones` | `publicaciones.deactivate` / `publicaciones.edit` |
| Activar o desactivar en `/admin/recursos` | `recursos.edit` / `recursos.deactivate` |
| Cancelar evento en `/admin/eventos` | `eventos.deactivate` |
| Suspender usuario | `usuarios.deactivate` (motivo obligatorio) |

Lo que sube un usuario con `moderacion.edit` se aprueba directo.

## 4. Flujo de una denuncia

1. `ReportButton` abre `MotivoDialog` y llama a `crearDenunciaAction`.
2. El servidor valida con Zod, comprueba que el contenido exista y siga visible (`obtenerObjetoDenunciable`) y copia `resumen`, `url` y `autor_id`. Así la cola sigue mostrando qué se denunció aunque el contenido se borre después.
3. En `/admin/moderacion`, **Retirar** oculta el contenido (`retirarObjeto`, siempre borrado lógico), cierra todas las denuncias pendientes de ese contenido, audita `RETIRAR_CONTENIDO` y avisa al autor. **Descartar** cierra las denuncias sin tocar el contenido.

| Tipo | Qué se oculta al retirar |
|---|---|
| `publicacion` | `posts.borrado = true` |
| `comentario` | `comentarios_posts.borrado = true` |
| `recurso` | `resources.activo = false` |
| `perfil` | `tutores.activo = false` (deja de recibir solicitudes) |
| `mensaje` | `mensajes_chat.borrado = true` |

Para agregar un tipo nuevo: sumarlo a `TipoDenuncia`, a `TIPOS_DENUNCIA`, al CHECK de la tabla y a los `switch` de `queries/moderacion.ts`.

## 5. Recursos pendientes

`getResources` y `getFeaturedResources` solo devuelven `estado_moderacion = 'aprobado'`, y la búsqueda global usa `getResources`. El detalle y la descarga de un recurso no aprobado solo los ven su autor y quien tenga `moderacion.view`.

Los archivos están en un bucket público: quien conozca la URL directa de un archivo pendiente podría abrirlo. La URL no se muestra a nadie más que al autor y a los moderadores.

## 6. Chats

La sala muestra los últimos 100 mensajes. `ChatRoom` se suscribe a los `INSERT` de `mensajes_chat` filtrados por asignatura y, cuando llega uno, hace `router.refresh()`: los datos con el nombre del autor siempre vienen del servidor. No hay mensajes privados.

Si los mensajes no aparecen en vivo, revisar en Supabase que la tabla esté en la publicación `supabase_realtime` y que exista la política `mensajes_chat_select_authenticated`.

Pendiente: no hay límite de mensajes por minuto (`shortcut:` en `chats/actions.ts`).

## 7. Normas y privacidad

El layout privado redirige a `/aceptar-normas` si `perfiles.normas_aceptadas_at` es NULL; al aceptar se guarda la fecha y se audita `ACEPTAR_NORMAS`. Para pedir de nuevo la aceptación tras un cambio de fondo en los textos, poner esa columna en NULL.

Los textos de `src/config/legal.ts` son una versión preliminar: la UNICAH debe revisarlos antes del piloto.

## 8. Pruebas

`pnpm test` incluye:

- `src/lib/rbac/roles.test.ts`: cada permiso de un rol y cada enlace del panel existen en el catálogo; el moderador modera pero no administra usuarios ni roles; estudiante y docente no tienen permisos de panel.
- `src/lib/validations/moderacion.test.ts`: motivo, denuncia y mensaje de chat.
