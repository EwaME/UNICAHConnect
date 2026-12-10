# Decisiones de diseño

## Integrante 3 — Eventos y Recursos

- **Sin borrado duro**: aunque el spec original de Eventos/Recursos no lo pedía
  explícitamente para todas las tablas, `RULES.md` prohíbe el borrado duro en todo
  el proyecto. `resources` ganó una columna `activo` (no estaba en el diseño
  original) y "eliminar" en la UI de eventos/recursos hace `status = 'cancelled'` /
  `activo = false` vía `UPDATE`, no un `DELETE` de fila. La excepción es
  `event_registrations`: cancelar tu propia inscripción sí borra la fila, porque no
  es un registro de negocio auditable de la misma forma que un evento o un recurso.
- **Autorización de Eventos vs. Recursos**: crear/editar/cancelar un evento requiere
  el permiso RBAC correspondiente (`eventos.create/edit/deactivate`), igual que el
  resto de módulos del panel. Subir un recurso está abierto a cualquier usuario
  autenticado (sin permiso RBAC), pero editar/eliminar un recurso ajeno sí requiere
  `recursos.edit`/`recursos.deactivate` — el propietario siempre puede modificar el
  suyo. Es un modelo híbrido (RBAC puro para eventos, RBAC + ownership para
  recursos) porque los recursos son contenido generado por cualquier estudiante,
  mientras que eventos es una capacidad más restringida.
- **Recordatorios de eventos**: no implementados. El envío real de notificaciones
  (email/push) depende del módulo de Notificaciones que construyen otros
  integrantes — queda pendiente para no duplicar esfuerzo. El campo
  `event_registrations.status` ya soporta un futuro estado dedicado si se necesita.
- **Calendario de eventos**: no implementado por límite de tiempo del sprint. El
  listado con filtro "Próximos/Todos" cubre el camino principal.
- **Panel `/admin/eventos` y `/admin/recursos`**: `admin-nav.ts` ya tenía estas
  entradas registradas, pero no se construyó un panel de administración separado —
  toda la gestión (crear, editar, cancelar/eliminar, ver inscritos) vive en
  `/eventos` y `/recursos`, donde también ocurre el registro/descarga. Un panel
  admin dedicado se puede armar después reutilizando las mismas queries y acciones
  si se necesita una vista de moderación centralizada.

## Persona C — Campus, materiales y búsqueda

- **Subida directa a Storage con URL firmada**: el navegador sube el archivo con un
  token de un solo path creado en el servidor (`lib/supabase/signed-upload.ts`); el
  archivo nunca pasa por Vercel (~4.5 MB por petición). Antes de registrar el recurso,
  el servidor verifica en Storage el tamaño y el tipo reales, y borra el archivo si no
  cumple. El límite se aplica en tres capas: formulario, servidor y bucket.
- **Videos (RF-13)**: la subida directa al bucket `resource-videos` (hasta 500 MB) es
  el flujo principal y está activada por defecto; solo `SUBIDA_VIDEOS_HABILITADA=false`
  la apaga. Requiere que el límite global de archivo de Supabase sea de al menos 500 MB
  (el plan gratuito permite 50 MB). El navegador sube con `XMLHttpRequest` para mostrar
  el progreso, porque `fetch` no lo expone. Compartir un enlace (RF-09) queda como
  opción secundaria; solo se aceptan YouTube y Google Drive, para que el iframe nunca
  cargue un dominio arbitrario.
- **Selector de campus (RF-03)**: el campus elegido vive en la cookie `campus_sel`, no
  en `perfiles.campus`. `campus_id = NULL` en un contenido significa "todos los campus".
  Cambiar de campus no se audita porque no modifica ningún registro de negocio.
- **Asignaturas N:M**: `asignaturas.es_comun` marca las que llevan todas las carreras;
  las demás se vinculan en `asignatura_carreras`. Editar una asignatura reemplaza sus
  filas en esa tabla con un `DELETE` real: son filas de relación, no registros
  auditables (el cambio queda en la auditoría de la asignatura, con antes y después).
- **Clasificación de recursos**: solo se asignan campus, carreras y asignaturas
  activos, y la asignatura debe ser común o de la carrera elegida. Al editar se
  conservan los valores actuales aunque se hayan desactivado. `subject` (texto libre)
  queda solo para los recursos anteriores.
- **Búsqueda global (RF-07)**: cubre recursos y publicaciones, respeta el campus
  elegido y escapa los comodines de `ILIKE`. Los tutores se agregarán cuando exista
  el módulo de tutorías (Persona B).
