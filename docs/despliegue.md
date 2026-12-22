# Despliegue en producción

Guía para construir, desplegar y operar el portal CPGMAE en un VPS con Dokploy y Docker Compose. Complementa la constitución técnica y las tareas T8.1–T8.3.

## 1. Arquitectura de despliegue

El despliegue usa un único dominio público y contenedores internos:

| Servicio   | Imagen/etapa                            | Puerto interno | Responsabilidad                                |
| :--------- | :-------------------------------------- | :------------- | :--------------------------------------------- |
| `postgres` | `postgres:18-alpine`                    | `5432`         | PostgreSQL 18 con volumen persistente          |
| `api`      | `apps/api/Dockerfile`, target `runtime` | `3001`         | API Express, autenticación, medios y salud     |
| `worker`   | misma imagen que `api`                  | —              | Jobs `pg-boss`, correo y revalidación          |
| `web`      | `apps/web/Dockerfile`                   | `3000`         | Next.js standalone y BFF de revalidación       |
| `migrate`  | `apps/api/Dockerfile`, target `tools`   | —              | Migraciones, seed y bootstrap (perfil `tools`) |

Rutas públicas en Dokploy/Traefik:

- `https://centroprovincialnordeste.com.co/` → `web:3000`
- `https://centroprovincialnordeste.com.co/api/*` → `api:3001`, conservando el prefijo `/api`
- `https://www.centroprovincialnordeste.com.co/*` → redirección permanente a `https://centroprovincialnordeste.com.co` conservando ruta y query string.

El dominio canónico es `https://centroprovincialnordeste.com.co`. No agregar `www` a `BETTER_AUTH_TRUSTED_ORIGINS`; el tráfico de `www` se redirige antes de llegar a la aplicación.

## 2. Monorepo y construcción de imágenes

Este repositorio es un workspace de pnpm. Las imágenes se construyen **desde la raíz del repositorio**, nunca desde `apps/api` o `apps/web` por separado:

```yaml
build:
  context: .
  dockerfile: apps/api/Dockerfile
```

Reglas del build:

- Node 24 y pnpm 12.18.0, usando `pnpm install --frozen-lockfile` y los manifiestos del workspace.
- `@cpgmae/contracts` y `@cpgmae/api-client` exportan desde `dist/`; se compilan antes de la API o de Next.js.
- La API se empaqueta con `pnpm deploy --prod` e incluye `@cpgmae/contracts`.
- Web usa `output: 'standalone'` y `outputFileTracingRoot` apuntando a la raíz del monorepo.
- `.dockerignore` excluye `web-legacy/`, `var/`, `node_modules`, `.next`, `dist`, pruebas y archivos de entorno local.

Verificación local de imágenes (requiere Docker activo):

```bash
docker build -f apps/api/Dockerfile -t cpgmae-api:local .
docker build -f apps/web/Dockerfile -t cpgmae-web:local .
```

## 3. Variables de producción

Usar [`.env.production.example`](../.env.production.example) como referencia. Los secretos se configuran en **Dokploy → Environment**; nunca se versionan ni se pasan como `ARG` de Docker.

Variables principales de la API y el worker:

| Variable                      | Obligatoria            | Valor/uso                                                                                   |
| :---------------------------- | :--------------------- | :------------------------------------------------------------------------------------------ |
| `NODE_ENV`                    | Sí                     | `production`                                                                                |
| `PORT`                        | Sí                     | `3001`                                                                                      |
| `APP_VERSION`                 | Recomendada            | Tag o versión del release                                                                   |
| `DATABASE_URL`                | Sí                     | `postgresql://cpgmae:<password>@postgres:5432/cpgmae`                                       |
| `UPLOAD_DIR`                  | Sí                     | `/var/lib/cpgmae/uploads` (ruta absoluta del volumen)                                       |
| `BETTER_AUTH_SECRET`          | Sí                     | Secreto aleatorio de al menos 32 caracteres                                                 |
| `BETTER_AUTH_URL`             | Sí                     | `https://centroprovincialnordeste.com.co`                                                   |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Sí                     | `https://centroprovincialnordeste.com.co`                                                   |
| `APP_PUBLIC_URL`              | Sí                     | `https://centroprovincialnordeste.com.co`                                                   |
| `RESEND_API_KEY`              | Sí                     | API key de Resend configurada en Dokploy                                                    |
| `RESEND_FROM`                 | Sí                     | `no-reply@centroprovincialnordeste.com.co`                                                  |
| `REVALIDATE_URL`              | Recomendada            | `http://web:3000/bff/revalidate`                                                            |
| `REVALIDATE_SECRET`           | Sí si hay revalidación | Mismo valor en API y web                                                                    |
| `TRUST_PROXY`                 | Recomendada            | `1` o el número de proxies de confianza de Dokploy/Traefik                                  |
| `ADMIN_ALERT_EMAIL`           | Opcional               | Correo institucional para alertas PQRSD vencidas; mapeado en `api` y `worker` desde Dokploy |

Variables de web:

| Variable            | Valor/uso                                 |
| :------------------ | :---------------------------------------- |
| `NODE_ENV`          | `production`                              |
| `PORT`              | `3000`                                    |
| `API_INTERNAL_URL`  | `http://api:3001/api/v1`                  |
| `SITE_URL`          | `https://centroprovincialnordeste.com.co` |
| `REVALIDATE_SECRET` | Mismo valor que en la API                 |

Notas:

- No configurar `API_PROXY_URL` en producción; el proxy `/api` lo resuelve Dokploy/Traefik.
- `BETTER_AUTH_URL` y `APP_PUBLIC_URL` usan el origen sin `/api`.
- En producción `RESEND_API_KEY` y `RESEND_FROM` son obligatorias para que la API y el worker arranquen.
- `ADMIN_ALERT_EMAIL` se mapea en `docker-compose.prod.yml`; puede dejarse vacío o sin definir en Dokploy y la API lo trata como no configurado.
- En Dokploy, el **Compose Type** debe ser `Docker Compose`, no `Stack`, porque el archivo usa `build`.

## 4. Volúmenes y permisos

- PostgreSQL: volumen nombrado `cpgmae_pgdata` montado en `/var/lib/postgresql` (PostgreSQL 18).
- Uploads: volumen nombrado `cpgmae_uploads` montado en `/var/lib/cpgmae/uploads` dentro de `api` y `worker`. Dokploy conserva los volúmenes nombrados entre despliegues y no se usan rutas absolutas del host.
- El usuario de las imágenes es `cpgmae` (`uid=1001`, `gid=1001`).
- Los archivos de `var/uploads` deben conservar las rutas relativas (`media/YYYY/MM/...`, `documents/...`, etc.) porque coinciden con `storage_key` y `thumbnail_key` de la base de datos.
- El volumen de PostgreSQL y el de uploads son persistidos por Docker; usar volumen nombrado permite respaldos administrados por Dokploy o mediante contenedores auxiliares.

## 5. Secuencia de despliegue en Dokploy

### 5.1. Preparación

1. Crear el proyecto en Dokploy apuntando al repositorio/tag de release con `docker-compose.prod.yml`.
2. Configurar el servicio Compose como `Docker Compose`, con `Compose Path` `./docker-compose.prod.yml`.
3. Configurar las variables de entorno en Dokploy; todas las variables del compose se resuelven desde el Environment de Dokploy.
4. Configurar DNS/TLS y las rutas de Dokploy/Traefik en el cutover, cuando el dominio deje de apuntar al sitio anterior:
   - dominio raíz y `/` → `web:3000`;
   - `/api` → `api:3001` sin quitar el prefijo;
   - `www` → redirección permanente al dominio canónico.
5. No exponer PostgreSQL ni puertos internos; Traefik solo debe publicar 80/443.

### 5.2. Base de datos, migraciones y snapshot

En un despliegue desde cero:

1. Levantar `postgres` y esperar su healthcheck.
2. Ejecutar migraciones y seed con el servicio `migrate`:

   ```bash
   docker compose -f docker-compose.prod.yml --profile tools run --rm migrate db:migrate
   docker compose -f docker-compose.prod.yml --profile tools run --rm migrate db:seed
   ```

   No ejecutar `db:seed:fixtures` en producción.

3. Para el despliegue con el snapshot verificado de desarrollo, restaurar el dump antes de iniciar la API y el worker. El snapshot debe haberse saneado localmente para excluir usuarios, sesiones, auditoría, intentos de login, PQRSD y el esquema `pgboss` de desarrollo. Conserva las noticias, medios, `news_images`, redirecciones y búsqueda ya migrados.

   ```bash
   docker compose -f docker-compose.prod.yml exec -T postgres \
     sh -c 'pg_restore --no-owner --no-privileges --exit-on-error \
       -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /ruta/al/cpgmae_snapshot.dump
   ```

4. Verificar que el migrador no tenga pendientes:

   ```bash
   docker compose -f docker-compose.prod.yml --profile tools run --rm migrate db:migrate
   ```

5. Confirmar el esquema `drizzle`, las extensiones `pg_trgm` y `unaccent` y la ausencia de datos de desarrollo.

### 5.3. Uploads

1. Identificar el volumen nombrado creado por Dokploy:

   ```bash
   docker volume ls | grep cpgmae_uploads
   ```

2. Extraer `uploads.tar.gz` dentro del volumen con un contenedor auxiliar:

   ```bash
   docker run --rm \
     -v <volumen_cpgmae_uploads>:/target \
     -v /ruta/al/uploads.tar.gz:/bundle/uploads.tar.gz:ro \
     alpine:3.20 sh -c '
       tar -xzf /bundle/uploads.tar.gz -C /target &&
       chown -R 1001:1001 /target &&
       find /target -type d -exec chmod 750 {} + &&
       find /target -type f -exec chmod 640 {} +
     '
   ```

3. Verificar que todos los `storage_key` y `thumbnail_key` de `media` existan en el volumen antes de exponer el portal.

### 5.4. Administrador y arranque

1. Crear el primer administrador sin reutilizar credenciales de desarrollo:

   ```bash
   docker compose -f docker-compose.prod.yml --profile tools run --rm \
     -e BOOTSTRAP_ADMIN_EMAIL=admin@centroprovincialnordeste.com.co \
     -e BOOTSTRAP_ADMIN_NAME="Administrador" \
     -e BOOTSTRAP_ADMIN_PASSWORD='contraseña-segura-de-12-a-128-caracteres' \
     migrate auth:bootstrap-admin
   ```

2. Iniciar/verificar `api`, `worker` y `web`.
3. Activar MFA al primer ingreso administrativo.

## 6. Verificación post-despliegue

- `GET https://centroprovincialnordeste.com.co/api/health`
- `GET https://centroprovincialnordeste.com.co/api/health/ready`
- `GET https://centroprovincialnordeste.com.co/`
- `https://www.centroprovincialnordeste.com.co/...` redirige a `https://centroprovincialnordeste.com.co/...`
- Una URL legacy de noticia responde 301 a `/noticias/<slug>`.
- Portada, listado y detalle de noticias cargan portada, cuerpo, galería de imágenes y documentos en el orden esperado.
- Imágenes y miniaturas `/api/v1/media/<id>` y `/api/v1/media/<id>/thumbnail/320|768|1280` responden.
- Búsqueda, sitemap y revalidación desde el panel funcionan.
- Login, MFA, restablecimiento de contraseña y notificaciones de PQRSD usan Resend correctamente.
- Cabeceras de seguridad y cookies `Secure` activas bajo HTTPS.
- Logs de API y worker sin errores críticos; colas `pgboss` creadas.

Verificación de datos esperada en el snapshot de noticias:

```sql
select count(*) from news where deleted_at is null;                 -- 93
select count(*) from news_images;                                   -- 207
select count(*) from media where kind = 'image'
  and visibility = 'public' and deleted_at is null;                 -- 246
select count(*) from news
  where body_html ilike '%<img%' or body_html ilike '%<figure%';   -- 0
select count(*) from redirects where deleted_at is null;            -- 93
select count(*) from search_documents where content_type = 'news';  -- 93
```

## 7. Respaldos y rollback

- Tomar un `pg_dump` inmediatamente después del despliegue y programar respaldos diarios con retención.
- Respaldar el volumen `cpgmae_uploads` de forma periódica y almacenar una copia fuera del VPS; también se puede configurar Volume Backups de Dokploy.
- Conservar el snapshot inicial, el dump previo a cada actualización y los tags de imagen.
- Antes del cutover: si falla el despliegue, detener el stack y mantener el DNS anterior.
- Después del cutover: para problemas de código, redeployar el tag anterior; para problemas de datos, restaurar el último dump y los uploads. No ejecutar `docker compose down -v` sin un respaldo verificado.
- Las migraciones son incrementales; no revertir el esquema borrando el volumen sin respaldo.
