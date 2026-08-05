# Changelog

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
