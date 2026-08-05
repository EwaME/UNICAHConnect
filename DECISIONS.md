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
