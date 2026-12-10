# Changelog

## Persona D — Moderación, administración y comunidad

- **Borrar publicaciones** ahora se guarda (`borrado = true`) y se audita; lo pueden hacer
  el autor o un moderador. No se aceptan comentarios ni "me gusta" en publicaciones borradas.
- **Denuncias** (RF-10): botón Denunciar en publicaciones, comentarios, recursos, perfiles
  de tutor y mensajes de chat.
- **Moderación** (RF-11, `/admin/moderacion`): retirar contenido o descartar denuncias con
  motivo; aprobar o rechazar recursos. Los recursos nuevos entran como pendientes.
- **Panel**: páginas de publicaciones, recursos, eventos, roles y auditorías.
- **Usuarios** (RF-12): suspender pide motivo y queda en auditoría.
- **Legal**: normas de uso, privacidad y derechos de autor en `/legal/...`; cada usuario
  debe aceptarlas una vez (`/aceptar-normas`).
- **Chats por asignatura** (RF-08, `/chats`): salas públicas en tiempo real.
- **Consejos, experiencias y primer ingreso** (RF-14 y RF-15): categorías nuevas del feed y
  página `/primer-ingreso`.
- Migración `drizzle/migrations/0011_moderacion_chats_normas.sql`; después correr
  `pnpm seed:rbac` para el permiso `moderacion`.
- Pruebas de permisos por rol y de validaciones. Detalle en
  `docs/MANUAL-TECNICO-MODERACION.md`.

## Persona B — Tutorías

- **Login**: se quitaron las cifras de ejemplo (350+ estudiantes, 45+ tutores...) del
  panel izquierdo; ahora lista lo que ofrece la plataforma.
- **Perfil de tutor** (`/tutorias/perfil-tutor`): descripción, modalidad, asignaturas
  del catálogo y horarios por día. Se puede pausar para dejar de recibir solicitudes.
- **Directorio** (`/tutorias`): búsqueda por nombre, asignatura o código y filtros
  por asignatura y día; respeta el campus del selector global (RF-03). Muestra el
  promedio de valoraciones y ordena por él.
- **Perfil público del tutor** (`/tutorias/[id]`): asignaturas, horarios, valoraciones
  y botón para solicitar tutoría con fecha, lugar y nota.
- **Mis solicitudes** (`/tutorias/solicitudes`): recibidas y enviadas, con aceptar,
  rechazar, completar o cancelar según el estado, y valoración de 1 a 5 estrellas al
  completar.
- Notificaciones en la aplicación y registro en auditoría en cada acción.
- Tablas nuevas: `tutores`, `tutor_asignaturas`, `tutor_disponibilidad`,
  `solicitudes_tutoria`, `valoraciones_tutoria` (migración
  `drizzle/migrations/0010_tutorias.sql`), con RLS cerrado, CHECKs y triggers que
  validan las transiciones y las valoraciones. No se modificó ninguna tabla existente.
- Pruebas: `pnpm test` (estados de solicitud y valoraciones).
- Tutorías aparece en la barra de navegación y en los accesos del dashboard.

## Integrante 3 — Eventos y Recursos

- **Eventos**: CRUD completo (`/eventos`, `/eventos/nuevo`, `/eventos/[id]`,
  `/eventos/[id]/editar`), inscripción/cancelación de inscripción con control de cupo,
  vista de inscritos para organizadores, sección de eventos recomendados según
  categorías a las que el usuario ya se inscribió.
- **Recursos**: subida con metadata (título, descripción, materia, categoría),
  listado con filtros y búsqueda, sección de destacados, vista previa (PDF embebido,
  imagen, o ícono por tipo de archivo), descarga con contador, compartir por enlace,
  eliminación (soft-delete) por el propietario o un moderador.
- Tablas nuevas: `events`, `event_registrations`, `resource_categories`, `resources`
  (migración `drizzle/migrations/0003_eventos_recursos.sql`), con RLS, policies,
  triggers de `updated_at` e índice de búsqueda de texto. Ninguna tabla existente fue
  modificada o eliminada.
- Buckets de Storage nuevos: `resource-files`, `event-images` (migración
  `drizzle/migrations/0004_event_resource_storage.sql`), con policies de
  lectura pública y escritura restringida a la carpeta del propio usuario.
