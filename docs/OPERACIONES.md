# Operación de UNICAH Connect

Guía para quien administra la base, los respaldos y el despliegue.

## Variables de entorno

| Variable | Dónde se usa | Origen |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Local y Vercel | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Local y Vercel | Supabase → Project Settings → API (publishable) |
| `SUPABASE_SERVICE_ROLE_KEY` | Local y Vercel (solo servidor) | Supabase → Project Settings → API (secret) |
| `DATABASE_URL` | Local y Vercel | Supabase → Connect → Transaction pooler (puerto 6543) |
| `DATABASE_MIGRATION_URL` | Solo local | Supabase → Connect → Session pooler (puerto 5432) |
| `NEXT_PUBLIC_APP_URL` | Local y Vercel | URL pública del sitio |

Las `NEXT_PUBLIC_*` se incrustan al compilar: después de cambiarlas hay que volver a desplegar.
`DATABASE_MIGRATION_URL` no va en Vercel.

## Migraciones

Las migraciones las corre una persona, nunca automáticamente.

1. `pnpm db:generate` (o `drizzle-kit generate --custom --name <nombre>` para SQL a mano: triggers, RLS).
2. Revisar el SQL generado en `drizzle/migrations/`.
3. `pnpm db:migrate`.
4. Si cambió el catálogo de permisos o roles: `pnpm seed:rbac` (es idempotente).

## Despliegue

1. Merge a `main`; Vercel despliega solo.
2. Supabase → Authentication → URL Configuration:
   - Site URL: la URL de producción.
   - Redirect URLs: `https://<produccion>/**` y `http://localhost:3000/**`.
3. Comprobar: `/api/health` devuelve `{"ok":true}`, el login funciona y `/admin/errores` abre sin errores nuevos.

Monitor de disponibilidad: apuntar un servicio externo (UptimeRobot, Better Stack) a `/api/health`; responde 503 si la base no contesta.

## Correo

No hay servidor SMTP propio: se usa el correo integrado de Supabase, que es muy limitado.
Por eso las notificaciones son solo dentro de la aplicación y la recuperación de contraseña
puede no llegar. Con "Confirm email" desactivado el registro no envía nada.

## Acceso de graduados

1. La persona envía `/solicitar-acceso`.
2. Un administrador (permiso `solicitudes.edit`) la aprueba en `/admin/solicitudes`: se crea la cuenta y se muestra
   una contraseña temporal **una sola vez**. Entregarla por un canal seguro y pedir que la cambie en su perfil.
3. Si se rechaza, queda el motivo en la solicitud; el solicitante no recibe aviso automático.

## Respaldos

Supabase gratuito no incluye respaldos. Hasta tener Supabase Pro (diarios):

```
pnpm backup                         # crea backups/<fecha>/
pnpm restore:verify backups/<fecha> # prueba la restauración sin tocar datos
```

- Guarda tablas de `public`, `auth.users`, `auth.identities` y los archivos de Storage, con hashes en `manifest.json`.
- La carpeta contiene hashes de contraseñas y datos personales: guardarla cifrada y fuera del repositorio (`backups/` está en `.gitignore`).
- Frecuencia sugerida: semanal, y antes de cada migración.
- `restore:verify` carga el respaldo en un schema temporal, compara cada tabla con la base viva y lo borra.
  Si hubo cambios después del respaldo, las tablas modificadas aparecerán como distintas.

### Restaurar en una base nueva

1. Crear el proyecto de Supabase y poner sus credenciales en `.env.local`.
2. `pnpm db:migrate` y `pnpm seed:rbac`.
3. `pnpm restore backups/<fecha> --sobrescribir` (vacía las tablas antes de cargar).
4. Subir de nuevo los archivos de `backups/<fecha>/storage/<bucket>/` a cada bucket.

La restauración completa (`--sobrescribir`) no se ha probado contra una base real; probarla primero en un proyecto
de pruebas antes de depender de ella.

## Errores

Los errores no controlados del servidor se guardan en la tabla `errores_app` y se ven en `/admin/errores`
(permiso `errores.view`, retención de 30 días). Los errores del navegador no se registran allí.
