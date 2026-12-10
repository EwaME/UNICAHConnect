# Manual técnico — Campus, recursos y búsqueda

Módulos de la Persona C del plan del proyecto: subida directa a Storage, catálogos académicos, selector de campus (RF-03), repositorio de recursos (RF-04/RF-06), video (RF-09/RF-13) y búsqueda global (RF-07).

Este documento describe **cómo están construidos** los módulos y cómo extenderlos. El uso desde la interfaz está en [MANUAL-USUARIO.md](MANUAL-USUARIO.md); las decisiones de diseño, en [DECISIONS.md](../DECISIONS.md); las reglas generales del proyecto, en [RULES.md](../RULES.md).

## Contenido

1. [Mapa de archivos](#1-mapa-de-archivos)
2. [Modelo de datos](#2-modelo-de-datos)
3. [Migraciones](#3-migraciones)
4. [Permisos y auditoría](#4-permisos-y-auditoría)
5. [Subida de archivos con URL firmada](#5-subida-de-archivos-con-url-firmada)
6. [Videos por enlace](#6-videos-por-enlace)
7. [Selector de campus (RF-03)](#7-selector-de-campus-rf-03)
8. [Catálogos académicos](#8-catálogos-académicos)
9. [Repositorio de recursos](#9-repositorio-de-recursos)
10. [Búsqueda global (RF-07)](#10-búsqueda-global-rf-07)
11. [Configuración y despliegue](#11-configuración-y-despliegue)
12. [Cómo extender](#12-cómo-extender)
13. [Solución de problemas](#13-solución-de-problemas)
14. [Pendientes y dependencias con otros módulos](#14-pendientes-y-dependencias-con-otros-módulos)

---

## 1. Mapa de archivos

### Base de datos

| Archivo | Contenido |
|---|---|
| `src/lib/db/schema/catalogos.ts` | Tablas `campus`, `carreras`, `asignaturas`, `asignatura_carreras` |
| `src/lib/db/schema/resources.ts` | Tabla `resources` (clasificación, tipo, formato, autoría) |
| `src/lib/db/schema/events.ts`, `posts.ts` | Columna `campus_id` agregada a `events` y `posts` |
| `src/lib/db/queries/catalogos.ts` | CRUD de catálogos, `filtroCampus()`, `asignaturaDeCarrera()` |
| `src/lib/db/queries/resources.ts` | Listado con clasificación, filtros y búsqueda de recursos |
| `src/lib/db/queries/busqueda.ts` | Búsqueda global de recursos y publicaciones |

### Validación y utilidades (sin dependencias de servidor; se usan también en el cliente)

| Archivo | Contenido |
|---|---|
| `src/lib/validations/archivos.ts` | Reglas por destino de subida (`DESTINOS_SUBIDA`), mensajes de tamaño, `sanitizeFileName` |
| `src/lib/validations/recursos.ts` | Esquemas de alta por archivo, por enlace, edición y formulario |
| `src/lib/validations/catalogos.ts` | Esquemas de campus, carrera, asignatura y selector de campus |
| `src/lib/validations/busqueda.ts` | Longitud mínima y máxima del texto de búsqueda |
| `src/lib/helpers/formato-recurso.ts` | Formatos (`pdf`, `documento`, …) y `formatoPorMime()` |
| `src/lib/helpers/enlace-video.ts` | `parsearEnlaceVideo()`: valida y normaliza YouTube/Drive |
| `src/lib/helpers/escape-like.ts` | Escapa `%`, `_` y `\` para `ILIKE` |
| `src/lib/helpers/db-errors.ts` | `isUniqueViolation()` (Postgres 23505) |
| `src/lib/storage/subir-con-progreso.ts` | Subida desde el navegador con progreso (`XMLHttpRequest`) |

### Solo servidor

| Archivo | Contenido |
|---|---|
| `src/lib/supabase/signed-upload.ts` | Firma, verificación y borrado de subidas; flag de videos |
| `src/lib/campus/seleccion.ts` | `getCampusSeleccionado()` y nombre de la cookie |
| `src/lib/actions/campus.ts` | `seleccionarCampusAction()` |

### Rutas

| Ruta | Archivos |
|---|---|
| `/admin/campus`, `/admin/carreras`, `/admin/asignaturas` | `page.tsx`, `*-client.tsx`, `actions.ts`, `loading.tsx` (patrón RULES.md §5) |
| `/recursos` | `page.tsx`, `actions.ts`, `loading.tsx` |
| `/recursos/subir` | `page.tsx` |
| `/recursos/[id]` | `page.tsx` |
| `/buscar` | `page.tsx`, `loading.tsx` |

### Componentes

| Archivo | Uso |
|---|---|
| `src/components/layout/campus-selector.tsx` | Selector de campus de la barra superior |
| `src/components/resources/ResourceUploadForm.tsx` | Formulario de publicación |
| `src/components/resources/ResourceFilters.tsx` | Filtros del listado |
| `src/components/resources/ResourceCard.tsx` | Tarjeta; exporta `asignaturaLabel()` |
| `src/components/resources/ResourcePreview.tsx` | Vista previa, descarga y apertura de enlaces |
| `src/components/resources/ResourceTypeIcon.tsx` | Ícono por formato o tipo MIME |
| `src/components/admin/catalogo-skeleton.tsx` | Skeleton compartido de los catálogos |

### Archivos de otros módulos que se tocaron

| Archivo | Cambio |
|---|---|
| `src/app/(private)/layout.tsx`, `src/components/layout/private-navbar.tsx` | Selector de campus y acceso a `/buscar` |
| `src/lib/db/queries/events.ts`, `src/app/(private)/eventos/page.tsx` | Filtro por campus en `getEvents` y `getRecommendedEvents` |
| `src/lib/db/queries/posts.ts`, `src/lib/actions/posts.ts`, `src/types/post.ts` | Filtro por campus en `listarPostsQuery`; `getPosts` lo toma de la cookie |
| `src/config/admin-nav.ts`, `src/lib/rbac/permissions.ts` | Entradas y permisos de catálogos |

---

## 2. Modelo de datos

```mermaid
erDiagram
    campus ||--o{ resources : "campus_id"
    campus ||--o{ events : "campus_id"
    campus ||--o{ posts : "campus_id"
    carreras ||--o{ asignatura_carreras : ""
    asignaturas ||--o{ asignatura_carreras : ""
    carreras ||--o{ resources : "carrera_id"
    asignaturas ||--o{ resources : "asignatura_id"
    resource_categories ||--o{ resources : "category_id"
```

### `campus`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | |
| `nombre` | text, único | Debe coincidir con `perfiles.campus` (texto) para el campus por defecto |
| `ciudad` | text, nulo | |
| `activo` | boolean | Borrado lógico |
| `created_at`, `updated_at` | timestamptz | `updated_at` por trigger `set_updated_at` |

### `carreras`

`id`, `nombre` (único), `codigo` (único, nulo, se guarda en mayúsculas), `activo`, fechas.

### `asignaturas` y `asignatura_carreras`

| Columna | Notas |
|---|---|
| `asignaturas.codigo` | Único, en mayúsculas (`MAT-101`) |
| `asignaturas.es_comun` | `true` = la llevan todas las carreras; entonces no tiene filas en `asignatura_carreras` |
| `asignatura_carreras` | PK compuesta (`asignatura_id`, `carrera_id`), FK con `ON DELETE CASCADE`, índice en `carrera_id` |

"La asignatura pertenece a la carrera X" significa `es_comun = true` **o** existe la fila (`asignatura_id`, X). Esa condición está en `asignaturaDeCarrera()` y se usa en el filtro del panel; la validación de recursos repite la misma regla.

### `resources` (columnas agregadas)

| Columna | Notas |
|---|---|
| `tipo` | `'archivo'` o `'enlace'` (CHECK) |
| `formato` | `pdf`, `documento`, `presentacion`, `hoja`, `imagen`, `video` o nulo (CHECK) |
| `file_url` | Ahora admite nulo (los enlaces no tienen archivo) |
| `file_path` | Ruta en Storage (`userId/uuid-nombre`); identifica el archivo de forma única |
| `enlace_url`, `enlace_proveedor` | URL normalizada y `'youtube'` o `'drive'` (CHECK) |
| `campus_id`, `carrera_id`, `asignatura_id` | Clasificación; nulos permitidos. `campus_id` nulo = todos los campus |
| `declaracion_autoria`, `autoria_aceptada_at` | RF-06. `false` solo en recursos anteriores a la migración 0009 |
| `subject` | Texto libre heredado; los recursos nuevos no lo usan |

CHECK `resources_tipo_contenido_check`: un recurso `archivo` exige `file_url`; uno `enlace` exige `enlace_url`.

### `events.campus_id` y `posts.campus_id`

uuid nulo con FK a `campus` e índice. Nulo = visible en todos los campus.

### Seguridad en base de datos

Todas las tablas nuevas tienen RLS activo y `REVOKE ALL` para `anon` y `authenticated`, igual que el resto del proyecto: la aplicación accede con Drizzle (rol de la base), no con la API REST de Supabase.

---

## 3. Migraciones

| Migración | Contenido | Tipo |
|---|---|---|
| `0006_bucket_videos` | Bucket `resource-videos` (500 MB, MP4/WebM/MOV, público, sin política de listado) | Personalizada |
| `0007_catalogos_campus` | Tablas de catálogos, `campus_id` en `resources`, `events` y `posts`; a mano: triggers, RLS, `REVOKE`, semilla del campus "Dios Espíritu Santo" | Generada + SQL manual |
| `0008_asignatura_carreras` | Tabla intermedia y `es_comun`; a mano: copia de `carrera_id` a la tabla intermedia, `es_comun = true` donde era nulo, RLS y `REVOKE` | Generada + SQL manual |
| `0009_repositorio_recursos` | Borra `asignaturas.carrera_id`; columnas nuevas de `resources`; a mano: CHECK de valores y relleno de `formato` y `file_path` en recursos existentes | Generada + SQL manual |

**Orden obligatorio:** la 0009 borra la columna que la 0008 copia. `pnpm db:migrate` las aplica en orden.

Al editar a mano una migración generada, el SQL extra va **al final**, separado con `--> statement-breakpoint`, y con un comentario que diga que es manual. No se modifica una migración ya aplicada en producción.

---

## 4. Permisos y auditoría

### Permisos (`src/lib/rbac/permissions.ts`)

`campus.*`, `carreras.*` y `asignaturas.*` con `view`, `create`, `edit` y `deactivate`. Solo el rol Administrador los tiene (`permisos: 'todos'`). Al agregar un permiso, hay que correr `pnpm seed:rbac`.

### Acciones

| Acción | Guard | Auditoría |
|---|---|---|
| `crear/editar/desactivar/activarCampusAction` | `campus.create` / `edit` / `deactivate` / `edit` | `CREAR_CAMPUS`, `EDITAR_CAMPUS`, `DESACTIVAR_CAMPUS`, `ACTIVAR_CAMPUS` |
| `crear/editar/desactivar/activarCarreraAction` | `carreras.*` (misma correspondencia) | `*_CARRERA` |
| `crear/editar/desactivar/activarAsignaturaAction` | `asignaturas.*` (misma correspondencia) | `*_ASIGNATURA` (incluye `carreraIds` antes y después) |
| `solicitarSubidaRecursoAction` | Sesión activa | — (no modifica registros) |
| `subirRecursoAction` | Sesión activa | `SUBIR_RECURSO` |
| `crearRecursoEnlaceAction` | Sesión activa | `CREAR_RECURSO_ENLACE` |
| `editarRecursoAction` | Propietario o `recursos.edit` | `EDITAR_RECURSO` |
| `desactivarRecursoAction` | Propietario o `recursos.deactivate` | `DESACTIVAR_RECURSO` |
| `incrementarDescargaAction` | Sesión activa | — |
| `seleccionarCampusAction` | Sesión activa | — (solo cambia una cookie) |

Activar exige `*.edit` y no `*.deactivate`, igual que el módulo de usuarios.

"Sesión activa" = `getActiveUser()`: hay sesión y el perfil no está suspendido.

---

## 5. Subida de archivos con URL firmada

Vercel limita cada petición a unos 4.5 MB, así que el archivo **nunca pasa por el servidor de Next**: el navegador lo sube directo a Supabase Storage con un token de un solo uso para una ruta.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as Server Action
    participant S as Supabase Storage
    participant DB as Postgres

    N->>N: validarArchivo() (tipo y tamaño)
    N->>A: solicitarSubidaRecursoAction({destino, nombre, tipo, tamano})
    A->>A: Zod + flag de videos
    A->>S: createSignedUploadUrl("userId/uuid-nombre") con service role
    S-->>A: signedUrl + token
    A-->>N: {bucket, path, token, signedUrl}
    N->>S: PUT signedUrl (XMLHttpRequest, con progreso)
    S-->>N: 200 (o 413 si supera el límite)
    N->>A: subirRecursoAction({...datos, destino, path})
    A->>A: Zod + validarClasificacion()
    A->>S: info(path) — tamaño y tipo reales
    alt no cumple
        A->>S: remove(path)
        A-->>N: error
    else cumple
        A->>DB: INSERT resources
        A->>DB: logAudit
        A-->>N: {id}
    end
```

### Destinos (`DESTINOS_SUBIDA`)

| Destino | Bucket | Máximo | Tipos |
|---|---|---|---|
| `recurso` | `resource-files` | 20 MB | PDF, Word, PowerPoint, Excel, JPG, PNG |
| `video` | `resource-videos` | 500 MB | MP4, WebM, MOV |

El destino se deduce del tipo MIME (`destinoPorTipo`). El límite se aplica en tres capas: formulario, servidor (`solicitudSubidaSchema` y después `info()` sobre el archivo real) y bucket (`file_size_limit` y `allowed_mime_types`).

### Garantías de seguridad

- La **ruta la decide el servidor**; el cliente no puede elegir dónde escribir. `esPathPropio()` exige `^userId/uuid-nombre$` al registrar.
- La clave de service role solo vive en `signed-upload.ts` (`import 'server-only'`). El navegador usa la clave anónima pública; el permiso lo da el token firmado.
- La verificación usa lo que **guarda Storage**, no lo que declara el cliente.
- `existeRecursoConArchivo(path)` impide registrar dos veces el mismo archivo.
- Si falla el `INSERT`, se borra el archivo para no dejar huérfanos.

### Por qué `XMLHttpRequest`

`fetch` no informa el avance de una subida. `subirConProgreso()` replica la petición de `uploadToSignedUrl` de `storage-js` (PUT multipart con `cacheControl` y el archivo en el campo vacío, cabeceras `apikey`, `Authorization` y `x-upsert`). **Si se actualiza `@supabase/storage-js`, conviene comparar esa función con la de la librería.**

Storage responde 413, o 400 con `"statusCode":"413"` en el cuerpo, cuando el archivo supera el límite del bucket **o el límite global del proyecto**; ambos casos se informan como error de tamaño.

### Archivos huérfanos conocidos

Si el usuario sube el archivo pero cierra la página antes de `subirRecursoAction`, el archivo queda en Storage sin recurso. Se pueden detectar comparando los objetos de los buckets con `resources.file_path`. No hay limpieza automática.

---

## 6. Videos por enlace

`parsearEnlaceVideo()` es la única puerta de entrada de URLs externas:

| Proveedor | Entradas aceptadas | Se guarda | Se incrusta |
|---|---|---|---|
| YouTube | `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/` (también `m.` y `www.`) | `https://www.youtube.com/watch?v=ID` | `https://www.youtube-nocookie.com/embed/ID` |
| Google Drive | `drive.google.com/file/d/ID/...`, `drive.google.com/open?id=ID` | `https://drive.google.com/file/d/ID/view` | `https://drive.google.com/file/d/ID/preview` |

Solo `https`, solo esos hosts y el ID se valida con una expresión regular. El iframe se construye siempre a partir del ID, nunca con la URL que escribió el usuario. La misma función se usa en el cliente (vista previa) y en el servidor (validación y normalización).

---

## 7. Selector de campus (RF-03)

- **Dónde se guarda:** cookie `campus_sel` (`httpOnly`, `sameSite=lax`, `secure` en producción, 1 año). Valor: un uuid de campus o `todos`. **Nunca** se escribe en `perfiles.campus`.
- **Cómo se resuelve** (`getCampusSeleccionado()`, cacheado por petición con `React.cache`):
  1. Cookie `todos` → sin filtro.
  2. Cookie con un campus **activo** → ese campus.
  3. Campus activo cuyo `nombre` coincide con `perfiles.campus` → ese campus.
  4. Si no → sin filtro.
- **Cómo filtra:** `filtroCampus(columna, campusId)` devuelve `campus_id = X OR campus_id IS NULL`, o `undefined` si no hay filtro (Drizzle ignora `undefined` dentro de `and()`).
- **Dónde se aplica:** `getResources`, `getFeaturedResources`, `getEvents`, `getRecommendedEvents`, `listarPostsQuery` (vía `getPosts`, que lee la cookie en el servidor) y la búsqueda global.
- **Al cambiar:** `seleccionarCampusAction` valida el valor, escribe la cookie y llama `revalidatePath('/', 'layout')`.

Para que una tabla nueva respete el selector, ver [12.3](#123-hacer-que-otro-contenido-respete-el-campus).

---

## 8. Catálogos académicos

Los tres módulos siguen el patrón de RULES.md §5 y comparten:

- Skeleton `CatalogoSkeleton`.
- El formulario se monta de nuevo en cada apertura (`key={formKey}`) para no arrastrar valores.
- Los nombres o códigos repetidos se detectan con `isUniqueViolation()` y se responden con un mensaje claro.
- Activar o desactivar usa una función común por módulo (`cambiarEstado*`).

### Reglas propias

- **Campus:** cualquier cambio revalida el layout raíz, porque el selector vive en el layout privado.
- **Carreras:** revalidan también `/admin/asignaturas`, que muestra sus nombres.
- **Asignaturas:**
  - Si `esComun` es `false`, `carreraIds` debe tener al menos un elemento (Zod `superRefine`).
  - Solo se asignan carreras activas; al editar se aceptan las que ya tenía aunque estén inactivas (`validarCarreras`).
  - Crear y editar corren en una transacción: `INSERT`/`UPDATE` de la asignatura y reemplazo de sus filas en `asignatura_carreras` (`DELETE` + `INSERT`). Ese `DELETE` es la excepción documentada en DECISIONS.md: son filas de relación, y el cambio queda en la auditoría de la asignatura.
  - El listado hace dos consultas (asignaturas y sus carreras) y las une en memoria, para no repetir filas por cada carrera.

---

## 9. Repositorio de recursos

### Clasificación

`validarClasificacion()` (en `recursos/actions.ts`) comprueba:

1. Campus y carrera existen y están activos.
2. La asignatura existe y está activa.
3. Si hay carrera, la asignatura es común o está vinculada a esa carrera.

Al editar, cada campo que no cambió se acepta aunque su catálogo se haya desactivado.

### Formato

Se calcula en el servidor con `formatoPorMime()` sobre el tipo MIME **real** que reporta Storage. La migración 0009 aplica el mismo criterio con un `CASE` en SQL; si se cambia uno, hay que cambiar el otro.

### Listado y filtros

- `getResources()` une `asignaturas`, `carreras` y `campus` con `LEFT JOIN` y devuelve `ResourceListItem` (recurso + `asignaturaCodigo`, `asignaturaNombre`, `carreraNombre`, `campusNombre`).
- Los parámetros de `/recursos` (`carreraId`, `asignaturaId`, `formato`, `categoryId`, `search`) se validan en `page.tsx` antes de llegar a la consulta; un valor inválido se ignora.
- La búsqueda cubre título, descripción, `subject`, nombre y código de la asignatura.
- En el cliente, el buscador espera 350 ms entre teclas antes de cambiar la URL.

### Descarga y apertura

`incrementarDescargaAction` suma uno a `downloads_count` y devuelve `file_url` o `enlace_url` según el tipo. La vista previa usa `<img>`, `<video>` o `<iframe>` según el formato.

---

## 10. Búsqueda global (RF-07)

- Página de servidor `/buscar?q=` con un `<form>` GET: funciona sin JavaScript.
- `busquedaSchema`: entre 2 y 100 caracteres después de `trim`.
- `buscarRecursos` reutiliza `getResources({ search, campusId, limit })`; `buscarPublicaciones` consulta `posts` con `borrado = false`.
- Hasta `LIMITE_POR_SECCION` (10) resultados por sección; si se llega al límite, se enlaza al listado completo de recursos.
- El texto se pasa por `patronContiene()`, que escapa los comodines; Drizzle lo envía como parámetro.
- La API antigua `/api/buscar` (usuarios) no se modificó y no tiene consumidores.

---

## 11. Configuración y despliegue

### Variables de entorno

| Variable | Dónde se usa | Notas |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | `signed-upload.ts` | Solo servidor. Nunca con prefijo `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `subir-con-progreso.ts` | Públicas por diseño |
| `SUBIDA_VIDEOS_HABILITADA` | `subidaVideosHabilitada()` | Activada por defecto. Solo `false` la apaga |

### Supabase

- **Límite global de archivo** (Storage → Settings): debe ser **≥ 500 MB** para aceptar videos grandes. El plan gratuito permite como máximo 50 MB; por encima, Storage rechaza la subida aunque el bucket permita 500 MB.
- Buckets `resource-files` y `resource-videos`: públicos de lectura, sin política de `SELECT` (no se pueden listar). Los crea la migración, no hay que crearlos a mano.
- Las URL firmadas de subida duran 2 horas.

### Pasos en un entorno nuevo

```
pnpm db:migrate
pnpm seed:rbac
```

Después, crear desde `/admin` los campus que falten. La semilla solo incluye "Dios Espíritu Santo".

### `next.config.ts`

`serverActions.bodySizeLimit: '25mb'` ya no hace falta para recursos. Se mantiene porque las imágenes de eventos y publicaciones todavía pasan el archivo por Server Actions.

---

## 12. Cómo extender

### 12.1 Agregar un formato de archivo

1. Agregar el tipo MIME en `DESTINOS_SUBIDA[destino].mimeTypes` y su extensión en `accept`.
2. Si es un formato nuevo, agregarlo a `FORMATOS_RECURSO` y a `formatoPorMime()`.
3. Migración: actualizar `allowed_mime_types` del bucket y, si hay formato nuevo, el CHECK `resources_formato_valores_check`.
4. Si hace falta, agregar el ícono en `ResourceTypeIcon`.

### 12.2 Agregar un proveedor de video

1. Agregar el host y la extracción del ID en `parsearEnlaceVideo()`, con URL canónica y de incrustación.
2. Agregarlo a `ProveedorVideo` y `PROVEEDOR_LABEL`.
3. Migración: actualizar el CHECK `resources_enlace_proveedor_check`.

### 12.3 Hacer que otro contenido respete el campus

1. Agregar `campusId: uuid('campus_id').references(() => campus.id)` y un índice a la tabla; generar la migración.
2. En la query de listado, agregar `filtroCampus(tabla.campusId, campusId)` a las condiciones.
3. En la página (Server Component) o la Server Action, obtener `campusId` con `getCampusSeleccionado()`. No aceptarlo desde el cliente.
4. En el formulario de creación, ofrecer el campus con `seleccion.campusId` como valor por defecto y validar en el servidor que esté activo.

### 12.4 Agregar los tutores a la búsqueda

Cuando exista el módulo de tutorías: crear `buscarTutores(texto, campusId)` en `busqueda.ts` con el mismo patrón (`patronContiene`, `filtroCampus`, `LIMITE_POR_SECCION`), llamarla en el `Promise.all` de `/buscar` y agregar su sección. No exponer correo, teléfono ni número de cuenta.

### 12.5 Usar la subida firmada en otro módulo

1. Agregar un destino a `DESTINOS_SUBIDA` (bucket, límite, tipos, `accept`, texto).
2. Agregarlo a `destinoSubidaSchema`.
3. Crear el bucket en una migración con el mismo límite y tipos.
4. En el módulo: una acción que llame `crearSubidaFirmada()`, `subirConProgreso()` en el cliente, y una acción que llame `verificarArchivoSubido()` antes de guardar.

---

## 13. Solución de problemas

| Síntoma | Causa probable | Qué revisar |
|---|---|---|
| Los videos grandes fallan con "el servidor de archivos aún no acepta este tamaño" | Límite global de Supabase menor que el archivo | Storage → Settings; plan del proyecto |
| "No se pudo preparar la subida" | Falta el bucket o la service role es incorrecta | Migración 0006 aplicada; `SUPABASE_SERVICE_ROLE_KEY` |
| "No se encontró el archivo subido" | La subida al bucket no terminó | Red del usuario; registros de Storage |
| El selector de campus no aparece | No hay campus activos | `/admin/campus` |
| El selector no oculta nada | Todo el contenido tiene `campus_id` nulo | Normal mientras los formularios no lo llenen |
| Los catálogos no aparecen en el menú del panel | Faltan los permisos sembrados | `pnpm seed:rbac` |
| "Ya existe un campus/una carrera/una asignatura con ese nombre o código" | Nombre o código repetido, aunque el existente esté inactivo | Reactivar el existente en vez de crear otro |
| La vista previa de Drive pide permiso | El archivo no está compartido públicamente | Compartir con "Cualquier persona con el enlace" |

---

## 14. Pendientes y dependencias con otros módulos

| Pendiente | Responsable |
|---|---|
| Tutores en la búsqueda global | Persona B (cuando exista el módulo de tutorías) |
| Llenar `campus_id` al crear publicaciones y eventos | Persona D y responsable de Eventos |
| Estado de moderación de recursos (pendiente o aprobado) antes de mostrarlos | Persona D (RF-11). Con buckets públicos, un archivo es accesible por URL aunque el recurso no esté aprobado; si se requiere, migrar a buckets privados con descargas firmadas usando `file_path` |
| Páginas `/admin/publicaciones`, `/admin/eventos`, `/admin/recursos`, `/admin/roles`, `/admin/auditorias` | Persona D |
| Pantalla de edición de recursos (`editarRecursoAction` ya acepta la clasificación) | Sin asignar |
| Imágenes de eventos y publicaciones con subida firmada | Responsables de esos módulos (ver 12.5) |
| `perfiles.campus` y `perfiles.carrera` como claves foráneas | Persona A |
| Limpieza de archivos huérfanos en Storage | Sin asignar |
