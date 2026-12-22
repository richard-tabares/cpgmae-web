# CPGMAE — Portal institucional

Monorepo del portal público y del panel administrativo de la Corporación Centro Provincial de Gestión Minero Agroempresarial del Alto Nordeste Antioqueño.

## Requisitos

- Node.js 24 LTS.
- pnpm 12.
- Git.
- Docker Desktop o Docker Engine con Docker Compose v2.20 o superior para el PostgreSQL local.

## Instalación

```bash
corepack enable
pnpm install
```

Las pruebas unitarias y de componentes no requieren PostgreSQL ni variables de entorno; las pruebas de integración y E2E sí. El cliente API, cuando se use en servidor, requiere `API_INTERNAL_URL` con la URL base de la API, por ejemplo `https://centroprovincialnordeste.com.co/api/v1` en producción o `http://localhost:3001/api/v1` en local.

## Dependencias del stack

El catálogo de pnpm fija versiones exactas y cada workspace declara directamente lo que consume. La lista completa, el propósito y la tarea consumidora están en [docs/dependencias.md](./docs/dependencias.md). No se agregan dependencias sin actualizar el catálogo, el manifiesto, el smoke test y la documentación.

## Almacenamiento local de uploads

Los archivos que cargue el administrador se guardan fuera de PostgreSQL y fuera de `apps/web/public`. En desarrollo se usa `var/uploads` en la raíz del repositorio.

```bash
pnpm storage:init
```

- `UPLOAD_DIR` usa `./var/uploads` por defecto en development y test.
- En producción es obligatorio y debe apuntar a una ruta absoluta del volumen persistente.
- La carpeta local se crea con permisos `0750`; las rutas externas existentes conservan sus permisos.
- `.gitkeep` conserva la carpeta y el contenido real está ignorado por Git.
- La API valida el almacenamiento antes de escuchar conexiones.

El contrato completo está en [docs/almacenamiento.md](./docs/almacenamiento.md). La carga, validación de archivos, checksum y miniaturas corresponden a T3.3.

## Entorno local con PostgreSQL

El entorno local usa PostgreSQL 18 en Docker y no requiere PostgreSQL instalado en el host.

```bash
pnpm db:up
```

El primer arranque crea `.env` desde `.env.example`, inicia el contenedor y espera a que esté saludable. Valores por defecto:

| Dato               | Valor                      |
| :----------------- | :------------------------- |
| Puerto             | `5434` (solo `localhost`)  |
| Usuario            | `cpgmae`                   |
| Contraseña         | `cpgmae` (solo desarrollo) |
| Base de desarrollo | `cpgmae_dev`               |
| Base de pruebas    | `cpgmae_test`              |

Comandos:

| Comando          | Descripción                                                      |
| :--------------- | :--------------------------------------------------------------- |
| `pnpm db:up`     | Crea `.env` si falta, inicia PostgreSQL y espera el healthcheck. |
| `pnpm db:down`   | Detiene el servicio y conserva los datos.                        |
| `pnpm db:reset`  | Elimina el volumen y recrea las bases; pide confirmación.        |
| `pnpm db:logs`   | Muestra los logs del servicio en seguimiento.                    |
| `pnpm db:status` | Informa si el servicio está saludable, iniciando o detenido.     |

Advertencias:

- `pnpm db:reset` borra todos los datos locales. También es necesario después de cambiar los scripts de inicialización, porque solo se ejecutan con un volumen vacío.
- Si el puerto `5434` está ocupado, cambia `POSTGRES_PORT` y las dos URL en `.env`.
- Si Docker no responde, inicia Docker Desktop o el daemon de Docker.
- Las credenciales de `.env.example` son exclusivamente de desarrollo y no deben usarse en producción.
- `apps/api` consume PostgreSQL; `apps/web` no tiene credenciales ni acceso directo a la base de datos.

## API local

La API arranca en `http://localhost:3001` y publica su healthcheck en `/api/health`.

```bash
pnpm --filter @cpgmae/api dev
```

Variables de la API:

| Variable                              | Valor por defecto       | Descripción                                                                                |
| :------------------------------------ | :---------------------- | :----------------------------------------------------------------------------------------- |
| `NODE_ENV`                            | `development`           | Entorno de ejecución: `development`, `test` o `production`.                                |
| `PORT`                                | `3001`                  | Puerto HTTP; entero entre 1 y 65535.                                                       |
| `LOG_LEVEL`                           | `info`                  | Nivel de pino: `fatal`, `error`, `warn`, `info`, `debug`, `trace` o `silent`.              |
| `APP_VERSION`                         | `0.0.0`                 | Versión reportada por el healthcheck y los logs.                                           |
| `TRUST_PROXY`                         | `false`                 | `true`, `false`, un número o una lista de direcciones de confianza.                        |
| `UPLOAD_DIR`                          | `./var/uploads`         | Raíz de uploads; en producción debe ser absoluta.                                          |
| `DATABASE_URL`                        | —                       | Cadena de conexión PostgreSQL; obligatoria.                                                |
| `BETTER_AUTH_SECRET`                  | —                       | Secreto de Better Auth; obligatorio y de al menos 32 caracteres.                           |
| `BETTER_AUTH_URL`                     | `http://localhost:3001` | Origen de la API para Better Auth; en producción, el dominio público.                      |
| `BETTER_AUTH_TRUSTED_ORIGINS`         | `http://localhost:3000` | Orígenes permitidos, separados por comas.                                                  |
| `RESEND_API_KEY`                      | —                       | Clave de Resend; obligatoria en producción. En desarrollo sin clave se registra el correo. |
| `RESEND_FROM`                         | —                       | Remitente verificado de Resend; obligatorio en producción.                                 |
| `ADMIN_ALERT_EMAIL`                   | —                       | Correo para alertas internas de jobs y PQRSD vencidas.                                     |
| `APP_PUBLIC_URL`                      | `BETTER_AUTH_URL`       | URL pública usada en enlaces de correo.                                                    |
| `REVALIDATE_URL`                      | —                       | URL del BFF de revalidación; opcional.                                                     |
| `REVALIDATE_SECRET`                   | —                       | Secreto de revalidación; obligatorio si `REVALIDATE_URL` existe.                           |
| `SECURITY_API_RATE_LIMIT_WINDOW_MS`   | `60000`                 | Ventana del límite general de la API en milisegundos.                                      |
| `SECURITY_API_RATE_LIMIT_MAX`         | `100`                   | Máximo de solicitudes generales por IP y ventana.                                          |
| `SECURITY_AUTH_RATE_LIMIT_WINDOW_MS`  | `900000`                | Ventana del límite de mutaciones de autenticación.                                         |
| `SECURITY_AUTH_RATE_LIMIT_MAX`        | `20`                    | Máximo de mutaciones de autenticación por IP y ventana.                                    |
| `SECURITY_LOGIN_RATE_LIMIT_WINDOW_MS` | `900000`                | Ventana para bloquear inicios de sesión fallidos.                                          |
| `SECURITY_LOGIN_RATE_LIMIT_MAX`       | `5`                     | Máximo de fallos por correo e IP antes del bloqueo.                                        |
| `ENV_FILE`                            | —                       | Ruta explícita al archivo de variables; si se declara, debe existir.                       |

- En desarrollo la API carga el `.env` de la raíz con `dotenv`; las variables del sistema tienen prioridad.
- `GET /api/health` responde `{ data: { status, service, version, uptimeSeconds, timestamp }, meta: {} }` sin consultar PostgreSQL.
- `GET /api/health/ready` consulta PostgreSQL y responde 200 o 503 con `SERVICE_UNAVAILABLE`.
- Toda respuesta incluye `x-request-id`; un UUID entrante válido se conserva.
- Los errores usan `{ error: { code, message, details, requestId } }` y el catálogo de `@cpgmae/contracts`.
- Los logs son JSON con request ID, método, ruta sin query, estado y duración; no incluyen cuerpos, cookies ni secretos.
- El límite de cuerpo JSON es 1 MB. Un cuerpo mayor responde 413 con `PAYLOAD_TOO_LARGE`.
- `GET /api/openapi.json` publica OpenAPI 3.1 generado desde los contratos compartidos, sin secretos ni datos personales y con `Cache-Control: no-store`. Se verifica con `pnpm openapi:check`.
- `GET /api/docs` publica una vista Redoc en tema oscuro con búsqueda, navegación por etiquetas, ejemplos, descarga del JSON y estados de carga, vacío y error.

### Seguridad de la API

- Todas las respuestas incluyen CSP estricta, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP y CORP. La API no emite HSTS; HSTS se configura en el proxy.
- No se habilita CORS y no se emite `X-Powered-By`.
- El límite general es de 100 solicitudes por IP cada 60 segundos; `/api/health` y `/api/health/ready` están exentos.
- Las mutaciones de `/api/auth/*` tienen un límite de 20 por IP cada 15 minutos. Better Auth mantiene su propio formato de error.
- El inicio de sesión se bloquea tras 5 fallos por correo e IP en 15 minutos; un login exitoso reinicia el contador y cada intento se registra en `login_attempts` sin contraseñas ni tokens.
- Las mutaciones de `/api/v1` exigen un `Origin` o `Referer` permitido y un token CSRF de doble cookie.
- `GET /api/v1/security/csrf` emite o reutiliza un token firmado por 8 horas, lo devuelve en el cuerpo y en la cookie `cpgmae.csrf` (`HttpOnly`, `SameSite=Lax`, `path=/`, `Secure` en producción).
- Las mutaciones deben enviar la cookie y la cabecera `x-csrf-token` con el mismo token. Los rechazos responden 403 con `details.reason` `origin_not_allowed` o `csrf_failed`.
- Las rutas de autenticación y CSRF usan `Cache-Control: no-store`.
- Las mutaciones servidor-servidor también deben enviar un `Origin` permitido; no existe bypass interno.
- Con `TRUST_PROXY=false` la API usa la IP de la conexión directa. Con proxy habilitado usa la IP reenviada por el proxy.
- El HTML enriquecido se sanea con una allowlist antes de almacenarse y al renderizarse. Se eliminan scripts, estilos, iframes, formularios, manejadores de eventos y esquemas peligrosos.

### Autenticación

- Better Auth atiende `/api/auth/*`; el registro público está deshabilitado.
- El único rol del sistema es `admin`, con permiso global `system:all`.
- MFA con TOTP es obligatorio para `admin`.
- `GET /api/v1/auth/me` devuelve usuario, sesión, roles, permisos y `mfaRequired`.
- La sesión dura 8 horas rodantes, se refresca cada 15 minutos y tiene un máximo absoluto de 7 días.
- La cookie de sesión es `HttpOnly`, `SameSite=Lax`, `path=/` y `Secure` en producción.
- Los errores de `/api/auth/*` usan el formato de Better Auth; `/api/v1/*` usa el formato uniforme.

Bootstrap del primer administrador:

```bash
BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
BOOTSTRAP_ADMIN_NAME="Administrador" \
BOOTSTRAP_ADMIN_PASSWORD="una-contraseña-segura" \
  pnpm --filter @cpgmae/api auth:bootstrap-admin
```

- El comando es idempotente y no sobrescribe un usuario existente.
- La contraseña debe tener entre 12 y 128 caracteres.
- La recuperación de contraseña y la verificación de correo quedan para T3.9.

### Base de datos

```bash
pnpm db:up
pnpm db:setup
```

Comandos:

| Comando                 | Descripción                                                                             |
| :---------------------- | :-------------------------------------------------------------------------------------- |
| `pnpm db:up`            | Inicia PostgreSQL 18 local.                                                             |
| `pnpm db:migrate`       | Aplica las migraciones pendientes sobre `cpgmae_dev`.                                   |
| `pnpm db:seed`          | Siembra roles, permisos, catálogos, menús y configuración inicial de forma idempotente. |
| `pnpm db:seed:fixtures` | Siembra catálogos, menús y fixtures de desarrollo; falla en producción.                 |
| `pnpm db:setup`         | Ejecuta migraciones y seed sobre `cpgmae_dev`.                                          |
| `pnpm test:integration` | Ejecuta la suite de integración contra `cpgmae_test`.                                   |

- La API no aplica migraciones ni seed al arrancar.
- `db:setup:test`, `db:migrate --test` y `db:seed --test` operan sobre `cpgmae_test`.
- Las pruebas de integración requieren `pnpm db:up` y usan transacciones revertidas.

## Portal público local

El frontend arranca en `http://localhost:3000` y consume la API en `/api/v1`. En desarrollo, Next reescribe `/api` hacia `http://localhost:3001` para conservar cookies first-party.

```bash
pnpm dev
```

Variables del frontend (crear `apps/web/.env.local` a partir de `apps/web/.env.example`):

| Variable            | Valor por defecto              | Descripción                                                 |
| :------------------ | :----------------------------- | :---------------------------------------------------------- |
| `API_INTERNAL_URL`  | `http://localhost:3001/api/v1` | URL absoluta que usan Server Components y el middleware.    |
| `API_PROXY_URL`     | `http://localhost:3001`        | Solo desarrollo; habilita el rewrite de `/api` en Next.     |
| `SITE_URL`          | `http://localhost:3000`        | Origen público para canónicas, sitemap, robots y JSON-LD.   |
| `REVALIDATE_SECRET` | —                              | Mismo secreto configurado en la API para `/bff/revalidate`. |

Rutas principales del portal:

- `/` portada con noticias, proyectos, datasets y calendario.
- `/institucional` y `/galeria`.
- `/transparencia` y las 10 secciones de la Resolución 1519.
- `/normatividad`, `/contratacion`, `/planes-y-proyectos`, `/presupuesto` y `/datos-abiertos`.
- `/noticias`, `/buscar` y `/documentos/[slug]`.
- `/atencion-y-servicios`, `/participa` y `/pqrsd`.
- `/politicas/*`, `/mapa-del-sitio`, `/sitemap.xml` y `/robots.txt`.

La API revalida el portal mediante `POST /bff/revalidate` con `{ paths }` y `x-revalidate-secret`. El middleware resuelve redirecciones activas con `GET /api/v1/redirects/resolve` y el sitemap se alimenta de `GET /api/v1/sitemap`.

## Comandos

| Comando              | Descripción                                                                                   |
| :------------------- | :-------------------------------------------------------------------------------------------- |
| `pnpm dev`           | Levanta el frontend en `http://localhost:3000` y la API en `http://localhost:3001`.           |
| `pnpm dev:worker`    | Levanta el worker de jobs y correo en modo desarrollo.                                        |
| `pnpm lint`          | Ejecuta ESLint en todos los paquetes y en `e2e/`; rechaza pruebas enfocadas o deshabilitadas. |
| `pnpm typecheck`     | Ejecuta TypeScript en modo estricto.                                                          |
| `pnpm test`          | Ejecuta las pruebas unitarias y de componentes con Vitest.                                    |
| `pnpm test:coverage` | Ejecuta todas las pruebas, genera cobertura y muestra el resumen por paquete.                 |
| `pnpm test:a11y`     | Ejecuta axe en componentes y en la portada y el catálogo; es un gate separado.                |
| `pnpm test:e2e`      | Ejecuta el humo E2E del portal en escritorio y móvil; excluye las pruebas `@a11y`.            |
| `pnpm check:links`   | Recorre el sitemap y verifica enlaces internos contra `SITE_URL`; requiere el portal activo.  |

> El verificador de enlaces hace muchas solicitudes. Para ejecutarlo contra una API local con rate limiting, usa `SECURITY_API_RATE_LIMIT_MAX=5000` al iniciar la API o ejecútalo contra staging.
> | `pnpm test:integration` | Ejecuta las pruebas de integración contra `cpgmae_test`; requiere `pnpm db:up`. |
> | `pnpm openapi:check` | Verifica que el documento OpenAPI coincida con el snapshot versionado. |
> | `pnpm openapi:generate` | Regenera el snapshot OpenAPI después de un cambio de contrato intencional. |
> | `pnpm db:migrate` | Aplica las migraciones pendientes sobre `cpgmae_dev`. |
> | `pnpm db:seed` | Siembra roles, permisos, catálogos, menús y configuración inicial. |
> | `pnpm db:seed:fixtures` | Siembra catálogos, menús y fixtures de desarrollo; falla en producción. |
> | `pnpm db:setup` | Ejecuta migraciones y seed sobre `cpgmae_dev`. |
> | `pnpm storage:init` | Crea y valida `UPLOAD_DIR` con permisos restringidos. |
> | `pnpm --filter @cpgmae/api auth:bootstrap-admin` | Crea el primer administrador con las variables `BOOTSTRAP_ADMIN_*`. |
> | `pnpm build` | Compila las aplicaciones y paquetes. |
> | `pnpm tokens:generate` | Regenera los tokens CSS y TypeScript desde la fuente única. |
> | `pnpm tokens:check` | Verifica que los tokens generados no tengan deriva. |
> | `pnpm format` | Formatea el código con Prettier. |
> | `pnpm format:check` | Verifica el formato sin modificar archivos. |
> | `pnpm validate` | Ejecuta tokens:check, lint, typecheck, cobertura, build y E2E; no ejecuta axe. |
> | `pnpm validate:affected` | Valida los paquetes afectados desde el último commit; no exige cobertura global ni axe. |

### Playwright

La primera vez hay que instalar el navegador:

```bash
pnpm exec playwright install chromium
```

Las pruebas E2E se ejecutan en Chromium de escritorio y en un viewport móvil de 360 × 800. `playwright.config.ts` inicia la API y el frontend, o reutiliza los servidores locales existentes. Requieren `pnpm db:up`, migraciones y fixtures (`pnpm db:seed:fixtures`). `pnpm test:e2e` ejecuta el humo y `pnpm test:a11y` ejecuta las pruebas de accesibilidad. Detén un servidor de producción en los puertos 3000 o 3001 antes de ejecutar E2E.

## Despliegue en producción

El despliegue de referencia usa Docker y Dokploy con el monorepo completo como contexto de build:

```bash
cp .env.production.example .env.production
docker compose --env-file .env.production -f docker-compose.prod.yml config
docker build -f apps/api/Dockerfile -t cpgmae-api:local .
docker build -f apps/web/Dockerfile -t cpgmae-web:local .
```

- `apps/api/Dockerfile` construye API y worker desde la raíz del workspace; el target `tools` permite ejecutar migraciones, seed y bootstrap.
- `apps/web/Dockerfile` usa la salida `standalone` de Next.js y compila antes `@cpgmae/contracts` y `@cpgmae/api-client`.
- `docker-compose.prod.yml` define `postgres`, `api`, `worker`, `web` y el perfil `tools` para tareas administrativas.
- El dominio canónico es `https://centroprovincialnordeste.com.co`; `www` redirige al dominio canónico.
- Las variables de producción están documentadas en [`.env.production.example`](./.env.production.example) y el runbook completo en [`docs/despliegue.md`](./docs/despliegue.md).
- En Dokploy las rutas son `/` → `web:3000` y `/api` → `api:3001`, conservando el prefijo `/api`. No configurar `API_PROXY_URL` en producción.
- Los uploads se montan como volumen persistente en `/var/lib/cpgmae/uploads` dentro de `api` y `worker`.

## Estructura

```text
apps/
  api/        API Express
    src/db/   Cliente Drizzle, esquema, migraciones y seed
  web/        Frontend Next.js
    src/components/ui/  Componentes base del sistema de diseño
packages/
  config/       Configuraciones compartidas de TypeScript, ESLint y Prettier
  contracts/    Esquemas compartidos, errores, paginación y tipos
  api-client/   Cliente HTTP tipado con validación de respuestas
e2e/          Pruebas E2E de Playwright
```

## Contratos y cliente API

- `@cpgmae/contracts` es la fuente única de esquemas, tipos, errores, paginación, UUID, fechas y autenticación.
- `@cpgmae/api-client` consume esos contratos, valida respuestas y normaliza errores.
- El navegador usa `/api/v1` por defecto; el servidor requiere una URL base absoluta.
- `GET /api/openapi.json` documenta las rutas públicas, administrativas, de autenticación y de salud; el snapshot versionado detecta cambios incompatibles.
- `GET /api/docs` ofrece la misma documentación en una interfaz Redoc de solo lectura, servida desde la API y sin recursos externos.

## Sistema de diseño

- La fuente única de tokens es `.specs/fase-0/T0.3-identidad/tokens.json`, versión 1.1.0.
- Los componentes base viven en `apps/web/src/components/ui` y se construyen con HTML semántico y Tailwind.
- `pnpm tokens:generate` regenera `apps/web/src/styles/tokens.generated.css` y `apps/web/src/lib/design-tokens/tokens.generated.ts`.
- `pnpm tokens:check` falla si los archivos generados no coinciden con la fuente única y se ejecuta dentro de `pnpm validate`.
- El catálogo interno está disponible en `http://localhost:3000/diseno`. No se enlaza desde la navegación pública ni se indexa.
- En producción el catálogo responde 404 salvo que se configure `DESIGN_SYSTEM_CATALOG=enabled`.
- Source Sans 3 y Lato se autoalojan en `apps/web/src/assets/fonts` con licencias OFL 1.1.
- Las pruebas de componentes usan Vitest, Testing Library y jest-dom; la accesibilidad usa axe en componentes y en E2E. Las convenciones están en [`docs/pruebas.md`](./docs/pruebas.md).

## Pruebas y calidad

- La estrategia completa está en [`docs/pruebas.md`](./docs/pruebas.md).
- `pnpm test:coverage` exige 80 % global en líneas, funciones, ramas y sentencias.
- `pnpm test:a11y` es un gate separado: analiza componentes, portada y catálogo con axe.
- Las pruebas enfocadas o deshabilitadas (`.only`, `.skip`, `.fixme`) se rechazan en lint y en ejecución.
- Las pruebas de integración con `cpgmae_test` y transacción revertida se implementan en T1.7 y T2.1.

## Ramas

- `main` es la rama estable.
- `develop` es la rama de integración y se crea después del primer commit autorizado.
- Las ramas de funcionalidad son cortas y salen de `develop`.
- No se crea ningún commit ni se hace push sin autorización explícita.

## CI

El CI lo administra el usuario directamente. El repositorio no incluye workflows y entrega los scripts locales de lint, typecheck, pruebas, cobertura y E2E. El pipeline debe ejecutar `pnpm validate` y `pnpm test:a11y` como gates separados.

## Nota

`web-legacy/` es el sitio anterior y no forma parte del workspace ni del repositorio. Se conserva solo en local para la migración de la Fase 6.
