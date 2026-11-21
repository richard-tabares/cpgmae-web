# Plan de Implementación: Fase 3 — API / Backend

**Spec de referencia:** `.specs/fase-3/fase-3-api-backend.spec.md`
**Fase:** 3 — API / Backend.
**Depende de:** T1.7 — Bootstrap de la API; T1.8 — Archivos y almacenamiento; T2.1 a T2.6 — Esquema, migraciones, búsqueda y catálogos; T3.1 — Better Auth, RBAC y MFA.
**Cubre:** T3.2 a T3.13. T3.1 y T3.12 conservan sus documentos y se referencian desde este maestro.
**Estado:** planificado.

## Decisiones acordadas

- La spec y el plan maestros cubren **T3.2 a T3.13**; T3.1 y T3.12 se referencian y solo se ajustan si la implementación encuentra una brecha real.
- **CRUD completo de usuarios, roles y permisos**, con protecciones para `admin`, `system:all`, último administrador y autoeliminación.
- **PQRSD con plazos legales por tipo** en días hábiles, calendario de festivos de Colombia, radicación anónima opcional, transiciones controladas, prórroga única y cierre con respuesta.
- **Archivos:** JPEG/PNG/WebP de 10 MB; PDF/DOCX/XLSX de 20 MB; miniaturas 320/768/1280; sin video ni audio.
- **Contenido:** publicación directa con programación por fecha, vista previa administrativa, 301 automática al cambiar slug, borrado lógico restaurable y revalidación.
- **Búsqueda:** páginas, noticias, documentos, normas, contratos, proyectos, planes, informes y datasets; solo contenido público; 20 por página; relevancia y luego fecha.
- **Correo:** Resend por API. En desarrollo y pruebas, sin `RESEND_API_KEY`, se registra el correo y no se envía. Se retiran SMTP y Nodemailer en T3.9.
- **Auditoría:** cambios mínimos, sin secretos ni datos personales sensibles.
- **Esquema:** se permite una migración correctiva `0007` para checklist documental, visibilidad de medios, prórrogas, moderación de comentarios y registro de correos.
- **Rutas:** lectura pública en `/api/v1/{recurso}`; administración en `/api/v1/admin/{recurso}`; PQRSD público en `/api/v1/pqrsd`.
- **OpenAPI:** generado desde Zod con `zod-openapi`; validación de request y response con los contratos compartidos.
- **Participación:** fuera de alcance; solo comentarios normativos.
- **Sin commit ni push** sin autorización explícita.

## 1. Análisis de Brecha y Arquitectura Técnica

### 1.1 Estado actual

- `apps/api/src/app.ts` monta `api/auth/*` con Better Auth, parsea JSON, monta `/api` y usa `requestId`, logger, not-found y error handler.
- `apps/api/src/http/api-router.ts` solo monta `/health` y `/v1/auth`.
- `apps/api/src/container.ts` compone `env`, `logger`, `database`, `uploadDir`, `auth`, `authContextService`, `healthService` y `readinessService`.
- `apps/api/src/modules/auth/` contiene autenticación, contexto, guards `requireSession`, `requirePermission`, `requireRole`, auditoría y bootstrap.
- `apps/api/src/storage/upload-dir.ts` resuelve y valida `UPLOAD_DIR`, pero no hay almacenamiento de archivos ni miniaturas.
- `apps/api/src/db/schema/` contiene 50 tablas de autenticación, contenido, misional, PQRSD y búsqueda.
- Las migraciones `0000` a `0006` están aplicadas; `0006` crea `search_documents`, `url_registry`, `pg_trgm`, `unaccent` y los triggers de URL y búsqueda.
- `apps/api/src/db/seed/` siembra RBAC, catálogos y fixtures; `seed-catalogs.ts` incluye 10 secciones de Transparencia y 12 configuraciones.
- `packages/contracts/src/` solo exporta `common`; no existen contratos de negocio.
- `packages/api-client/src/` tiene un cliente HTTP genérico; no hay endpoints de negocio.
- Dependencias instaladas: `multer`, `file-type`, `sharp`, `sanitize-html`, `pg-boss`, `helmet`, `express-rate-limit`, `cookie-parser`, `nodemailer`, `zod` 4.6.7.
- No existen módulos de usuarios, contenido, misional, búsqueda, PQRSD, jobs, seguridad de borde ni OpenAPI.

### 1.2 Hallazgos que condicionan el plan

- La base ya tiene el modelo completo; la Fase 3 agrega comportamiento, no rediseña tablas.
- `search_documents` ya indexa páginas, noticias, documentos, eventos, normas, contratos, proyectos, datasets y FAQ; faltan planes e informes y la agregación de categorías/etiquetas de noticias.
- `url_registry` ya reserva URLs; la API debe usarlo para validar slugs, restauraciones y enlaces internos.
- El trigger `register_content_url` ya crea URLs al insertar o actualizar; la API debe complementar la redirección 301 cuando cambie el slug.
- El trigger `sync_search_documents` ya elimina filas con `deleted_at`; la API debe filtrar además por fecha de publicación y visibilidad.
- `audit_log` ya es inmutable; el servicio de auditoría existente se reutiliza con un helper de diferencias mínimas.
- `authContextService` ya devuelve roles y permisos; se reutiliza en todos los guards.
- `login_attempts` ya existe; T3.12 lo usará para el bloqueo de login.
- La API no debe migrar ni sembrar al arrancar; la migración `0007` se aplica con el comando existente.
- Resend sustituye a Nodemailer; la dependencia `nodemailer` se retira en T3.9 y se actualizan `docs/dependencias.md`, `apps/api/src/dependencies.test.ts`, `apps/api/package.json` y `pnpm-workspace.yaml`.

### 1.3 Estructura objetivo

```text
apps/api/src/
├── app.ts
├── server.ts
├── worker.ts
├── container.ts
├── config/
│   └── env.ts
├── core/
│   ├── audit/
│   │   └── audit-diff.ts
│   ├── content/
│   │   ├── revalidation.ts
│   │   ├── slug.ts
│   │   └── url-registry.ts
│   ├── files/
│   │   ├── checksum.ts
│   │   ├── file-validation.ts
│   │   ├── image-processing.ts
│   │   └── media-storage.ts
│   ├── http/
│   │   ├── async-handler.ts
│   │   ├── pagination.ts
│   │   ├── response-validation.ts
│   │   └── validation.ts
│   ├── permissions/
│   │   ├── catalog.ts
│   │   └── permission.ts
│   ├── pqrsd/
│   │   ├── business-days.ts
│   │   ├── deadlines.ts
│   │   └── radicado.ts
│   ├── search/
│   │   └── query.ts
│   ├── security/
│   │   ├── csrf.ts
│   │   ├── origin.ts
│   │   └── sanitize.ts
│   └── email/
│       ├── email-service.ts
│       ├── resend-email-service.ts
│       └── templates/
├── jobs/
│   ├── boss.ts
│   ├── queues.ts
│   ├── worker.ts
│   └── handlers/
│       ├── content-revalidate.ts
│       ├── email-send.ts
│       ├── login-attempts-cleanup.ts
│       ├── pqrsd-due-check.ts
│       └── session-cleanup.ts
├── modules/
│   ├── audit/
│   ├── budgets/
│   ├── contracts/
│   ├── datasets/
│   ├── documents/
│   ├── events/
│   ├── faqs/
│   ├── galleries/
│   ├── media/
│   ├── menus/
│   ├── news/
│   ├── norms/
│   ├── openapi/
│   ├── pages/
│   ├── permissions/
│   ├── plans/
│   ├── pqrsd/
│   ├── projects/
│   ├── redirects/
│   ├── reports/
│   ├── roles/
│   ├── search/
│   ├── settings/
│   ├── transparency/
│   └── users/
├── http/
│   └── api-router.ts
└── storage/
    ├── upload-dir.ts
    └── storage-paths.ts

packages/contracts/src/
├── common/
│   ├── error.ts
│   ├── pagination.ts
│   └── primitives.ts
├── auth/
├── users/
├── rbac/
├── media/
├── content/
│   ├── pages.ts
│   ├── news.ts
│   ├── documents.ts
│   ├── menus.ts
│   ├── settings.ts
│   ├── redirects.ts
│   ├── events.ts
│   ├── faqs.ts
│   └── galleries.ts
├── mission/
│   ├── transparency.ts
│   ├── norms.ts
│   ├── contracts.ts
│   ├── plans.ts
│   ├── budgets.ts
│   ├── reports.ts
│   ├── projects.ts
│   └── datasets.ts
├── search/
├── pqrsd/
├── admin/
└── index.ts
```

Cada módulo de `apps/api/src/modules/[dominio]/` usa el patrón existente de la constitución:

- `[dominio].routes.ts`
- `[dominio].controller.ts`
- `[dominio].service.ts`
- `[dominio].repository.ts`
- `[dominio].schemas.ts`
- `[dominio].mapper.ts`
- `[dominio].errors.ts`

Los controladores no acceden a Drizzle; los repositorios no contienen reglas de negocio; la composición se hace en `container.ts`.

### 1.4 Dependencias y versiones

- `zod`: 4.6.7, ya instalado.
- `resend`: nueva dependencia de ejecución en `apps/api`, registrada en el catálogo de `pnpm-workspace.yaml`.
- `zod-openapi`: nueva dependencia de ejecución en `apps/api`, compatible con Zod 4; se registra en el catálogo.
- `multer`, `file-type`, `sharp`, `sanitize-html`, `pg-boss`, `helmet`, `express-rate-limit` y `cookie-parser`: ya instalados.
- `nodemailer`: se retira en T3.9; no se usa en código nuevo.
- No se agregan ORM, frameworks HTTP, validadores ni librerías de fechas adicionales.
- Las fechas hábiles se calculan con utilidades propias y `Intl.DateTimeFormat` para `America/Bogota`; no se agrega `date-fns`.

### 1.5 Topología de rutas

```text
/api/health
/api/health/ready

/api/auth/*

/api/v1/
├── auth/me
├── security/csrf
├── search
├── pages
├── pages/:slug
├── news
├── news/rss.xml
├── news/categories
├── news/tags
├── documents
├── documents/:slug
├── documents/:slug/download
├── documents/:slug/versions/:version/download
├── media/:id
├── media/:id/thumbnail/:size
├── menus/:location
├── settings/public
├── redirects/:path?
├── events
├── faqs
├── galleries
├── transparency
├── norms
├── norms/:slug
├── contracts
├── contracts/:slug
├── plans
├── budgets
├── reports
├── projects
├── datasets
├── pqrsd
├── pqrsd/:radicado
├── pqrsd/:radicado/attachments/:id
└── admin/
    ├── users
    ├── roles
    ├── permissions
    ├── audit
    ├── media
    ├── documents
    ├── pages
    ├── news
    ├── news/categories
    ├── news/tags
    ├── menus
    ├── settings
    ├── redirects
    ├── events
    ├── faqs
    ├── galleries
    ├── transparency
    ├── norms
    ├── norm-comments
    ├── contracts
    ├── plans
    ├── budgets
    ├── reports
    ├── projects
    ├── datasets
    └── pqrsd
```

Reglas de montaje:

- `createApiRouter` compone routers públicos y administrativos por separado.
- Los routers administrativos aplican `requireSession`, `requirePermission` y la comprobación de MFA.
- Los routers públicos no aplican autenticación, salvo `security/csrf` y las rutas que así lo requieran.
- `/api/openapi.json` se monta fuera de `/api/v1`.
- Better Auth y salud conservan su ubicación actual.
- Las rutas literales (`/news/rss.xml`, `/news/categories`, `/news/tags`, `/settings/public`, `/transparency`, `/search`) se montan antes de las rutas con `:slug` para evitar colisiones.
- Las rutas de descarga se montan antes de la ruta de detalle del mismo recurso.

### 1.6 Convenciones de módulo

- Request y response se validan con esquemas Zod de `@cpgmae/contracts`.
- Los DTO se infieren con `z.infer`; no se duplican tipos manuales.
- Los errores de dominio se traducen a `AppError` con código estable.
- Las listas usan `{ items, page, pageSize, total, totalPages }`.
- Las fechas se serializan en ISO 8601; la presentación en Colombia se deja al frontend.
- Los servicios reciben el actor y el requestId para auditoría.
- Las mutaciones usan transacciones cuando afectan varias tablas.
- Los archivos se escriben fuera de la base y se referencian por `media.id`.
- Los slugs se normalizan a kebab-case; las URLs empiezan por `/`.
- Los permisos se declaran en `core/permissions/catalog.ts` y se siembran en RBAC.
- Los eventos de auditoría siguen el patrón `dominio.accion`.

### 1.7 Orden de implementación

1. T3.9 — jobs, worker y Resend (se adelanta porque T3.2, T3.4, T3.10 y T3.11 dependen de correo y revalidación).
2. T3.2 — usuarios, roles, permisos y auditoría.
3. T3.3 — archivos, medios y documentos.
4. T3.4 — páginas y noticias.
5. T3.5 — menús, configuración, redirecciones, eventos, FAQ y galerías.
6. T3.6 — transparencia, normatividad y contratación.
7. T3.7 — planeación, presupuesto, informes, proyectos y datos abiertos.
8. T3.8 — búsqueda.
9. T3.10 — PQRSD público.
10. T3.11 — PQRSD administrativo.
11. T3.12 — seguridad de API, conforme a su spec y plan existentes.
12. T3.13 — OpenAPI, contratos y pruebas de toda la API.

T3.9 debe estar disponible antes de T3.2 para el restablecimiento de contraseña. T3.9 y T3.3 pueden avanzar en ramas separadas si no comparten archivos; T3.2 inicia cuando T3.9 esté integrado. T3.4 a T3.7 comparten el servicio de archivos y URLs; se integran secuencialmente.

## 2. Migración 0007 y Ajustes de Datos

### 2.1 `users`

- `must_change_password boolean not null default false`.
- `is_active boolean not null default true`.
- Índice `users_is_active_idx`.
- El seed y el bootstrap dejan `must_change_password = false` y `is_active = true`.
- `authContextService` devuelve `null` si el usuario está inactivo.
- `requirePermission` responde 403 `password_change_required` si el flag está activo y la ruta no es el cambio de contraseña.

### 2.2 `media`

- `visibility text not null default 'private'`.
- `CHECK (visibility in ('public', 'private'))`.
- Índice `media_visibility_idx`.
- `thumbnail_key` conserva la miniatura de 768 px; las rutas de 320 y 1280 se derivan del mismo checksum y se sirven por tamaño.
- La visibilidad se recalcula cuando el contenido que referencia el medio se publica, actualiza, elimina o restaura.

### 2.3 `documents`

- `accessibility_checked boolean not null default false`.
- `accessibility_notes text`.
- `CHECK` no aplica; la validación de publicación se hace en el servicio.
- La sección de Transparencia se valida mediante `transparency_items`; no se agrega columna directa.
- La versión 1 se inserta al crear el documento; las siguientes incrementan `current_version`.

### 2.4 `pqrsd_requests`

- `extended_due_at timestamp with time zone`.
- `extension_reason text`.
- `extension_count integer not null default 0`.
- `CHECK (extension_count between 0 and 1)`.
- El plazo efectivo es `coalesce(extended_due_at, due_at)`.
- El job de vencimiento usa el plazo efectivo.

### 2.5 `pqrsd_messages` y `pqrsd_attachments`

- `pqrsd_messages.visibility text not null default 'public'`, `CHECK (visibility in ('public', 'internal'))`.
- `pqrsd_attachments.visibility text not null default 'public'`, `CHECK (visibility in ('public', 'internal'))`.
- Los mensajes internos y sus adjuntos no se devuelven en la consulta pública.
- Los adjuntos públicos se sirven solo con radicado y código válidos.

### 2.6 `norm_comments`

- `parent_id uuid` autorreferente con `onDelete: restrict`.
- `status text not null default 'pendiente'`, `CHECK (status in ('pendiente', 'aprobado', 'rechazado'))`.
- `moderated_by uuid` referencia `users.id` con `onDelete: set null`.
- `moderated_at timestamp with time zone`.
- `CHECK (comment_type <> 'comentario' or parent_id is not null)`.
- Índices `norm_comments_parent_status_idx` y `norm_comments_status_idx`.
- Un proyecto normativo usa `comment_type = 'proyecto_normativo'` y `parent_id` nulo.
- Un comentario usa `comment_type = 'comentario'` y `parent_id` apunta al proyecto.

### 2.7 `email_deliveries`

```text
id uuid pk default uuidv7()
dedupe_key text not null unique
recipient text not null
template text not null
subject text not null
status text not null check (status in ('queued','sent','failed','logged'))
provider_id text
error text
attempts integer not null default 0
sent_at timestamptz
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

- Índices por `status`, `template` y `created_at`.
- No almacena cuerpo del mensaje, tokens ni enlaces de restablecimiento.
- Se elimina a los 365 días mediante el job de limpieza.

### 2.8 Búsqueda

- Extender `sync_search_documents` para `plans` y `reports`.
- Agregar triggers `plans_sync_search` y `reports_sync_search`.
- Para `news`, calcular `category` y `tags` desde `news_category_links` y `news_tag_links`.
- Agregar triggers en `news_category_links` y `news_tag_links` que reejecuten la sincronización de la noticia.
- Para `documents`, `norms`, `plans` y `reports`, usar `publication_date` como `published_at` cuando exista.
- Para `transparency_items`, actualizar `search_documents.section_code` del contenido asociado.
- La consulta pública filtra `deleted_at is null`, `published_at is null or published_at <= now()` y visibilidad pública.

### 2.9 Migración y seed

- Generar `0007_phase3_adjustments.sql` con Drizzle Kit y revisar el SQL antes de aplicarlo.
- No reescribir migraciones aplicadas.
- Actualizar `meta/_journal.json` y los snapshots con el comando `db:generate`.
- Ampliar `rbac-catalog.ts` con los permisos atómicos de la Fase 3; el rol `admin` conserva `system:all`.
- No crear roles adicionales en el seed; el CRUD permite crearlos después.
- Los fixtures de desarrollo incluyen al menos un documento, una página programada, una noticia, una norma, un contrato, un presupuesto, un dataset y una PQRSD de cada estado.

## 3. Contratos Compartidos

### 3.1 `common`

- `errorSchema`: código, mensaje, detalles y requestId.
- `paginationQuerySchema`: página y tamaño con valores por defecto.
- `paginatedSchema(item)`: items, page, pageSize, total y totalPages.
- `idSchema`: UUID.
- `slugSchema`: minúsculas, números y guiones, 2 a 120 caracteres.
- `urlPathSchema`: ruta interna que empieza por `/` o URL `http`/`https`.
- `isoDateSchema` y `dateOnlySchema`.
- `sortOrderSchema`.

### 3.2 `auth`, `users` y `rbac`

- `authContextSchema` reutiliza el contrato de T3.1.
- `createUserSchema`, `updateUserSchema`, `assignRolesSchema`, `resetPasswordSchema`.
- `userListQuerySchema` y `userSchema`.
- `createRoleSchema`, `updateRoleSchema`, `roleSchema`.
- `createPermissionSchema`, `updatePermissionSchema`, `permissionSchema`.
- `auditEventSchema` y `auditListQuerySchema`.

### 3.3 `content`

- `pageCreateSchema`, `pageUpdateSchema`, `pageSchema`, `pageListQuerySchema`.
- `newsCreateSchema`, `newsUpdateSchema`, `newsSchema`, `newsListQuerySchema`.
- `categorySchema`, `tagSchema`.
- `mediaSchema`, `mediaListQuerySchema`, `thumbnailSizeSchema`.
- `documentCreateSchema`, `documentUpdateSchema`, `documentSchema`, `documentVersionSchema`.
- `menuSchema`, `menuItemSchema`, `menuTreeSchema`.
- `settingSchema`, `settingUpdateSchema`.
- `redirectSchema`, `redirectListQuerySchema`.
- `eventSchema`, `faqSchema`, `gallerySchema`, `galleryItemSchema`.

### 3.4 `mission`

- `transparencySectionSchema`, `transparencyItemSchema`, `transparencyLandingSchema`.
- `normSchema`, `normListQuerySchema`, `normCommentSchema`, `normCommentModerationSchema`.
- `contractSchema`, `contractDocumentSchema`, `contractListQuerySchema`.
- `planSchema`, `budgetSchema`, `budgetItemSchema`, `reportSchema`, `projectSchema`, `datasetSchema`, `datasetResourceSchema`.

### 3.5 `search` y `pqrsd`

- `searchQuerySchema`: texto, tipo, sección, categoría, año, desde, hasta, página y tamaño.
- `searchResultSchema` y `searchFacetsSchema`.
- `pqrsdCreateSchema`: tipo, anonimato, datos de contacto, asunto, cuerpo, consentimiento y adjuntos.
- `pqrsdReceiptSchema`: radicado, código, plazo y estado.
- `pqrsdConsultSchema`: estado, historial, mensajes públicos y adjuntos.
- `pqrsdAdminListQuerySchema`, `pqrsdAssignSchema`, `pqrsdMessageSchema`, `pqrsdStatusSchema`, `pqrsdExtensionSchema`, `pqrsdReportQuerySchema`.

### 3.6 Reglas de contratos

- Todos los schemas exportan tipos inferidos.
- Las respuestas usan `.strict()` cuando el contrato lo permita para detectar campos inesperados en pruebas.
- Los enums se declaran como uniones de literales en TypeScript y `z.enum` en Zod.
- Los mensajes de validación están en español y son accionables.
- Los contratos no contienen lógica de negocio ni acceso a datos.
- `packages/contracts/src/index.ts` exporta todos los barrels.
- `packages/contracts/src/exports.test.ts` se amplía para verificar los exports nuevos.

## 4. Infraestructura Transversal

### 4.1 Configuración de entorno

Agregar a `apps/api/src/config/env.ts`:

```text
RESEND_API_KEY=            # obligatoria en producción
RESEND_FROM=               # obligatoria en producción; remitente verificado
ADMIN_ALERT_EMAIL=         # alertas internas; por defecto el correo de contacto
APP_PUBLIC_URL=            # enlaces de correo; por defecto BETTER_AUTH_URL
REVALIDATE_URL=            # opcional; URL del BFF de revalidación
REVALIDATE_SECRET=         # obligatoria si REVALIDATE_URL existe
```

Reglas:

- En producción, `RESEND_API_KEY`, `RESEND_FROM` y `ADMIN_ALERT_EMAIL` son obligatorias.
- En desarrollo y pruebas, si falta `RESEND_API_KEY`, el servicio registra y no envía.
- `REVALIDATE_URL` y `REVALIDATE_SECRET` se validan juntas.
- No se registran claves ni secretos en logs.
- `.env.example` reemplaza los marcadores SMTP por los de Resend y revalidación.

### 4.2 Errores y validación

- `core/http/validation.ts` valida body, query y params con Zod y responde 422 con detalles por campo.
- `core/http/async-handler.ts` captura promesas y delega en `next`.
- `core/http/pagination.ts` normaliza página y tamaño y calcula `totalPages`.
- `core/http/response-validation.ts` valida respuestas en pruebas y desarrollo; en producción solo registra.
- Códigos nuevos: `VALIDATION_ERROR`, `CONFLICT`, `NOT_FOUND`, `FORBIDDEN`, `RATE_LIMITED`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `TRANSITION_NOT_ALLOWED`, `PASSWORD_CHANGE_REQUIRED`, `TRANSPARENCY_SECTION_REQUIRED`, `ACCESSIBILITY_CHECK_REQUIRED`, `FILE_SIGNATURE_MISMATCH`.
- Los errores de dominio conservan `details.reason` cuando aplique.

### 4.3 Sanitización

- `core/security/sanitize.ts` usa `sanitize-html` con allowlist de etiquetas: `p`, `br`, `strong`, `em`, `u`, `s`, `ul`, `ol`, `li`, `h2`, `h3`, `h4`, `blockquote`, `a`, `img`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `caption`, `figure`, `figcaption`.
- Atributos permitidos: `href`, `title`, `alt`, `src`, `width`, `height`, `colspan`, `rowspan`, `scope`, `loading`.
- Protocolos permitidos: `http`, `https`, `mailto`, `tel`; se eliminan `javascript:`, `data:` y manejadores `on*`.
- Las imágenes exigen `alt`; si falta, se rechaza el contenido.
- El texto plano se deriva con una función que elimina etiquetas, normaliza espacios y recorta a 20000 caracteres.
- La sanitización se aplica en los servicios de páginas, noticias, eventos, FAQ, proyectos, normas, contratos, datasets y comentarios normativos.

### 4.4 URLs, slugs y redirecciones

- `core/content/slug.ts` normaliza a kebab-case, elimina acentos y caracteres no permitidos.
- `core/content/url-registry.ts` consulta y reserva URLs en `url_registry`.
- Al crear o actualizar, si el slug cambia:
  1. Calcular la URL anterior y la nueva.
  2. Insertar o actualizar `redirects` con código 301 y `reason = 'slug_change'`.
  3. No permitir cadenas: si ya existe una redirección desde la URL anterior, actualizar su destino.
  4. Mantener la URL anterior en `url_registry` con `kind = 'redirect'`.
- Al eliminar lógicamente, conservar la URL.
- Al restaurar, verificar que `url_registry` siga apuntando al contenido.
- Las URLs internas de menús y redirecciones se validan contra `url_registry` o rutas base conocidas.

### 4.5 Auditoría

- `core/audit/audit-diff.ts` calcula solo campos modificados.
- Se enmascaran correos, teléfonos y documentos en `before`/`after` cuando el evento no sea de PQRSD administrativo.
- Se registran `actorUserId`, `action`, `entityType`, `entityId`, `ipAddress`, `userAgent` y `requestId`.
- No se auditan lecturas, salvo exportaciones y descargas administrativas sensibles.
- La escritura de auditoría no revierte la operación principal; si falla, se registra el error.

### 4.6 Permisos

Catálogo inicial:

```text
users:read, users:write
roles:read, roles:write
permissions:read, permissions:write
audit:read
media:read, media:write
documents:read, documents:write
pages:read, pages:write
news:read, news:write
menus:read, menus:write
settings:read, settings:write
redirects:read, redirects:write
events:read, events:write
faqs:read, faqs:write
galleries:read, galleries:write
transparency:read, transparency:write
norms:read, norms:write
contracts:read, contracts:write
plans:read, plans:write
budgets:read, budgets:write
reports:read, reports:write
projects:read, projects:write
datasets:read, datasets:write
pqrsd:read, pqrsd:write, pqrsd:assign, pqrsd:export
```

- El rol `admin` conserva `system:all`.
- Los permisos se siembran de forma idempotente.
- Los módulos usan `requirePermission('recurso:acción')`.
- Las rutas de solo lectura usan el permiso `read`; las mutaciones usan `write`.

### 4.7 Almacenamiento de archivos

- `core/files/media-storage.ts` escribe bajo `UPLOAD_DIR` con rutas relativas:
  - `media/{yyyy}/{mm}/{uuid}.{ext}`
  - `media/{yyyy}/{mm}/{uuid}-320.webp`, `-768.webp`, `-1280.webp`
  - `documents/{yyyy}/{mm}/{uuid}.{ext}`
  - `pqrsd/{yyyy}/{mm}/{uuid}.{ext}`
- `core/files/file-validation.ts` valida extensión, MIME declarado, firma binaria y tamaño.
- `core/files/image-processing.ts` usa Sharp para leer dimensiones, rotar según EXIF, eliminar metadatos y generar WebP.
- `core/files/checksum.ts` calcula SHA-256 por streaming.
- Los nombres originales se conservan solo como metadatos; nunca se usan como ruta.
- Si la escritura falla, se elimina el archivo temporal y no se inserta la fila.
- Si la inserción falla, se elimina el archivo escrito.
- La descarga usa `res.sendFile` con `Content-Disposition`, `Content-Type`, `ETag` y `Cache-Control` cuando es público.

### 4.8 Revalidación

- `core/content/revalidation.ts` encola `content.revalidate` con rutas afectadas.
- Si `REVALIDATE_URL` no existe, registra `revalidation_skipped` y no falla.
- La llamada usa `POST`, `x-revalidate-secret` y timeout de 5 segundos.
- Reintentos: 3, con backoff exponencial.
- No se espera la respuesta para completar la publicación.

### 4.9 Permisos de archivos y descargas

- Medios públicos: `GET /api/v1/media/:id` y miniaturas, solo si `visibility = 'public'` y no eliminados.
- Documentos públicos: descarga por slug; la versión vigente es la actual; las anteriores se descargan por número.
- Adjuntos PQRSD: solo con sesión administrativa o radicado + código válidos.
- Nunca se devuelve `storageKey` en respuestas públicas.
- Las respuestas de descarga privada usan `Cache-Control: private, no-store`.

## 5. T3.2 — Usuarios, Roles, Permisos y Auditoría

<a id="t32"></a>

### 5.1 Archivos

```text
apps/api/src/modules/users/
apps/api/src/modules/roles/
apps/api/src/modules/permissions/
apps/api/src/modules/audit/
packages/contracts/src/users/
packages/contracts/src/rbac/
```

### 5.2 Endpoints

- `GET /api/v1/admin/users`
- `POST /api/v1/admin/users`
- `GET /api/v1/admin/users/:id`
- `PATCH /api/v1/admin/users/:id`
- `POST /api/v1/admin/users/:id/deactivate`
- `POST /api/v1/admin/users/:id/reactivate`
- `PUT /api/v1/admin/users/:id/roles`
- `POST /api/v1/admin/users/:id/reset-password`
- `GET /api/v1/admin/roles`
- `POST /api/v1/admin/roles`
- `GET /api/v1/admin/roles/:id`
- `PATCH /api/v1/admin/roles/:id`
- `DELETE /api/v1/admin/roles/:id`
- `PUT /api/v1/admin/roles/:id/permissions`
- `GET /api/v1/admin/permissions`
- `POST /api/v1/admin/permissions`
- `GET /api/v1/admin/permissions/:id`
- `PATCH /api/v1/admin/permissions/:id`
- `DELETE /api/v1/admin/permissions/:id`
- `GET /api/v1/admin/audit`
- `GET /api/v1/admin/audit/:id`

### 5.3 Reglas

- Crear usuario usa el flujo interno de Better Auth con registro habilitado solo para el servicio; no se expone registro público.
- El usuario creado recibe `must_change_password = true` y `emailVerified = true`.
- La contraseña temporal se genera con al menos 16 caracteres y se devuelve una sola vez en la respuesta de creación.
- El restablecimiento de contraseña encola un correo con enlace temporal; no devuelve contraseña.
- Desactivar elimina sesiones y pone `is_active = false`.
- `authContextService` rechaza usuarios inactivos.
- `requirePermission` bloquea rutas administrativas si `must_change_password` es verdadero, salvo `POST /api/v1/auth/change-password` (Better Auth).
- El rol `admin` no se elimina ni cambia de slug.
- `system:all` no se elimina ni cambia de clave.
- Un rol con usuarios asignados no se elimina.
- No se puede desactivar al último administrador.
- No se puede quitar el rol `admin` al último administrador.
- Un usuario no puede desactivarse a sí mismo.

### 5.4 Tareas atómicas

- [ ] Agregar columnas `must_change_password` e `is_active` en la migración `0007`.
- [ ] Actualizar `authContextService` para rechazar usuarios inactivos y exponer `mustChangePassword`.
- [ ] Crear contratos de usuarios, roles, permisos y auditoría.
- [ ] Crear repositorios y servicios de usuarios, roles y permisos.
- [ ] Implementar creación de usuario y cambio obligatorio de contraseña.
- [ ] Implementar desactivación, reactivación y revocación de sesiones.
- [ ] Implementar CRUD de roles y asignación de permisos.
- [ ] Implementar CRUD de permisos con validación `recurso:acción`.
- [ ] Implementar protecciones de sistema y último administrador.
- [ ] Implementar restablecimiento de contraseña mediante el servicio de correo (T3.9).
- [ ] Implementar visor de auditoría con filtros y paginación.
- [ ] Ampliar `rbac-catalog.ts` y el seed con el catálogo de permisos.
- [ ] Registrar auditoría de todas las mutaciones.
- [ ] Agregar pruebas unitarias de reglas y validaciones.
- [ ] Agregar pruebas de integración de CRUD, protecciones y auditoría.

### 5.5 Pruebas mínimas

- Crear usuario, iniciar sesión, cambiar contraseña y acceder a una ruta administrativa.
- Correo duplicado responde 409.
- Contraseña temporal inválida responde 422.
- Desactivar usuario revoca sesión y bloquea login.
- No se puede eliminar `admin` ni `system:all`.
- No se puede quitar el último administrador.
- Rol con usuarios asignados no se elimina.
- Auditoría no permite update ni delete.
- Filtros de auditoría por actor, acción, entidad y fecha.

### 5.6 Cobertura EARS

RF-F3-21 a RF-F3-44.

## 6. T3.3 — Archivos, Medios y Documentos

<a id="t33"></a>

### 6.1 Archivos

```text
apps/api/src/modules/media/
apps/api/src/modules/documents/
apps/api/src/core/files/
apps/api/src/storage/storage-paths.ts
packages/contracts/src/media/
packages/contracts/src/content/documents.ts
```

### 6.2 Endpoints

- `POST /api/v1/admin/media` (multipart, campo `file`)
- `GET /api/v1/admin/media`
- `GET /api/v1/admin/media/:id`
- `DELETE /api/v1/admin/media/:id`
- `GET /api/v1/media/:id`
- `GET /api/v1/media/:id/thumbnail/:size`
- `GET /api/v1/admin/documents`
- `POST /api/v1/admin/documents`
- `GET /api/v1/admin/documents/:id`
- `PATCH /api/v1/admin/documents/:id`
- `DELETE /api/v1/admin/documents/:id`
- `POST /api/v1/admin/documents/:id/restore`
- `POST /api/v1/admin/documents/:id/versions`
- `GET /api/v1/admin/documents/:id/versions`
- `GET /api/v1/documents`
- `GET /api/v1/documents/:slug`
- `GET /api/v1/documents/:slug/download`
- `GET /api/v1/documents/:slug/versions/:version/download`

### 6.3 Reglas

- Imágenes: `image/jpeg`, `image/png`, `image/webp`; 10 MB; máximo 8000 × 8000 px.
- Documentos: `application/pdf`, DOCX y XLSX; 20 MB.
- Los MIME de Office se validan con extensión y firma ZIP; se rechazan archivos que no sean Office.
- `altText` es obligatorio para imágenes informativas; `caption` y `credit` son opcionales.
- La subida devuelve `warnings` cuando el checksum ya existe.
- Las miniaturas se generan en WebP y se sirven con `Cache-Control: public, max-age=31536000, immutable` si el medio es público.
- `media.visibility` inicia en `private`; se hace `public` cuando un documento, página, noticia, evento, galería, norma, contrato, plan, informe, proyecto o dataset publicado lo referencia.
- Al eliminar el contenido, se recalcula la visibilidad de los medios; si no quedan referencias públicas, vuelve a `private`.
- La creación de documento exige `mediaId` de tipo documento, descripción, tipo, fecha y al menos una sección de Transparencia.
- `accessibilityChecked` debe ser `true` para publicar.
- Las advertencias no bloqueantes: enlace HTTP, fuente/autor faltantes, checksum duplicado.
- La versión 1 se inserta al crear; cada nueva versión incrementa `currentVersion` y actualiza `mediaId` y `checksumSha256`.
- La descarga pública usa el nombre original saneado en `Content-Disposition`.
- El borrado lógico de documento no borra el medio ni las versiones.
- La restauración valida la URL canónica y vuelve a calcular visibilidad.

### 6.4 Tareas atómicas

- [ ] Agregar `media.visibility` y `documents.accessibility_checked`/`accessibility_notes` a la migración `0007`.
- [ ] Crear `storage-paths.ts` y `media-storage.ts`.
- [ ] Crear validación de extensión, MIME y firma binaria.
- [ ] Integrar Sharp para dimensiones, orientación, limpieza de metadatos y miniaturas.
- [ ] Implementar checksum SHA-256 y advertencia de duplicado.
- [ ] Crear contratos de medios y documentos.
- [ ] Implementar subida, listado, detalle y borrado lógico de medios.
- [ ] Implementar servidor público de medios y miniaturas con visibilidad.
- [ ] Implementar creación de documentos con versión inicial.
- [ ] Implementar actualización, borrado, restauración y nueva versión.
- [ ] Validar sección de Transparencia y checklist de accesibilidad.
- [ ] Implementar descargas pública y por versión.
- [ ] Implementar recálculo de visibilidad de medios.
- [ ] Agregar pruebas unitarias de validación y miniaturas.
- [ ] Agregar pruebas de integración de carga, rechazo, versiones y descargas.

### 6.5 Pruebas mínimas

- Imagen válida genera tres miniaturas y metadatos.
- Imagen sin alt responde 422.
- Archivo con firma falsa responde 415.
- Imagen mayor a 10 MB responde 413.
- Documento mayor a 20 MB responde 413.
- DOCX/XLSX válidos se aceptan; ZIP común se rechaza.
- Documento sin sección de Transparencia responde 422.
- Documento sin checklist responde 422.
- Nueva versión incrementa y conserva la anterior.
- Documento eliminado no se descarga públicamente.
- Restauración válida vuelve a publicar.
- Medio privado no se sirve sin autorización.
- Checksum duplicado devuelve advertencia.

### 6.6 Cobertura EARS

RF-F3-45 a RF-F3-72.

## 7. T3.9 — Jobs, Worker y Correo

<a id="t39"></a>

### 7.1 Archivos

```text
apps/api/src/worker.ts
apps/api/src/jobs/
apps/api/src/core/email/
apps/api/src/modules/jobs/ (solo si se expone administración de colas)
packages/contracts/src/admin/email.ts (si se expone consulta)
```

### 7.2 Dependencias y configuración

- Agregar `resend` al catálogo y a `apps/api/package.json`.
- Retirar `nodemailer` de `apps/api/package.json`, `pnpm-workspace.yaml`, `docs/dependencias.md` y `apps/api/src/dependencies.test.ts`.
- Agregar `RESEND_API_KEY`, `RESEND_FROM`, `ADMIN_ALERT_EMAIL`, `APP_PUBLIC_URL`, `REVALIDATE_URL` y `REVALIDATE_SECRET` a `env.ts` y `.env.example`.
- En producción faltantes de Resend impiden el arranque.
- En desarrollo/pruebas sin clave, el servicio escribe el correo en el log con destinatario enmascarado y estado `logged`.

### 7.3 Colas

```text
email.send
content.revalidate
pqrsd.due-check
session.cleanup
login-attempts.cleanup
email-deliveries.cleanup
```

- `email.send`: envía un correo; reintentos 3 con backoff 1, 5 y 15 minutos.
- `content.revalidate`: llama al BFF; reintentos 3.
- `pqrsd.due-check`: diario a las 06:00 America/Bogota; marca vencidas y alerta.
- `session.cleanup`: diario a las 03:00; elimina sesiones expiradas.
- `login-attempts.cleanup`: diario a las 03:15; elimina intentos con más de 90 días.
- `email-deliveries.cleanup`: diario a las 03:30; elimina registros con más de 365 días.
- Los jobs usan claves de idempotencia: `email:{deliveryId}`, `revalidate:{contentType}:{contentId}:{version}`, `pqrsd-due:{yyyy-mm-dd}`.
- El worker se inicia con `src/worker.ts`; scripts `dev:worker`, `start:worker` y `worker` en el Dockerfile de la fase 8.

### 7.4 Plantillas

- `pqrsd.received`: acuse con radicado, código, plazo y enlace de consulta.
- `pqrsd.response`: respuesta con radicado y enlace.
- `pqrsd.overdue`: alerta interna con radicado, tipo, plazo y responsable.
- `user.reset_password`: enlace temporal.
- `user.verify_email`: enlace de verificación.
- `system.alert`: fallo reiterado de correo o job.
- Todas incluyen versión texto y HTML, sin imágenes de seguimiento ni enlaces acortados.
- Los enlaces usan `APP_PUBLIC_URL`; los tokens no se registran en logs ni en `email_deliveries`.

### 7.5 Tareas atómicas

- [ ] Crear `email_deliveries` en la migración `0007`.
- [ ] Configurar `pg-boss` y el worker.
- [ ] Crear el servicio de correo con interfaz y adaptador Resend.
- [ ] Implementar fallback de log en desarrollo/pruebas.
- [ ] Crear plantillas y renderizador texto/HTML.
- [ ] Implementar `email.send` con reintentos e idempotencia.
- [ ] Implementar `content.revalidate`.
- [ ] Implementar `pqrsd.due-check`.
- [ ] Implementar limpiezas de sesiones, intentos y registros de correo.
- [ ] Configurar callbacks de Better Auth para restablecer contraseña y verificar correo.
- [ ] Alertar fallos reiterados al correo administrativo.
- [ ] Agregar scripts de worker y actualizar documentación.
- [ ] Agregar pruebas unitarias de plantillas, negocio de fechas y adaptador.
- [ ] Agregar pruebas de integración de cola con PostgreSQL y correo simulado.

### 7.6 Pruebas mínimas

- Sin `RESEND_API_KEY`, el envío queda `logged` y no hay red.
- Con clave simulada, el envío queda `sent` y guarda `provider_id`.
- Un fallo reintenta y termina `failed` tras 3 intentos.
- Un fallo reiterado genera alerta.
- El worker marca una PQRSD vencida.
- La limpieza elimina sesiones e intentos antiguos.
- La revalidación sin URL se omite sin fallar.
- La revalidación con URL llama al BFF y reintenta.
- El correo de restablecimiento no contiene tokens en logs.

### 7.7 Cobertura EARS

RF-F3-173 a RF-F3-192.

## 8. T3.4 — Páginas y Noticias

<a id="t34"></a>

### 8.1 Archivos

```text
apps/api/src/modules/pages/
apps/api/src/modules/news/
packages/contracts/src/content/pages.ts
packages/contracts/src/content/news.ts
```

### 8.2 Endpoints

- `GET /api/v1/admin/pages`
- `POST /api/v1/admin/pages`
- `GET /api/v1/admin/pages/:id`
- `PATCH /api/v1/admin/pages/:id`
- `DELETE /api/v1/admin/pages/:id`
- `POST /api/v1/admin/pages/:id/restore`
- `GET /api/v1/admin/pages/:id/preview`
- `GET /api/v1/pages`
- `GET /api/v1/pages/:slug`
- `GET /api/v1/admin/news`
- `POST /api/v1/admin/news`
- `GET /api/v1/admin/news/:id`
- `PATCH /api/v1/admin/news/:id`
- `DELETE /api/v1/admin/news/:id`
- `POST /api/v1/admin/news/:id/restore`
- `GET /api/v1/admin/news/:id/preview`
- `GET /api/v1/news`
- `GET /api/v1/news/:slug`
- `GET /api/v1/news/rss.xml`
- `GET /api/v1/news/categories`
- `GET /api/v1/news/tags`
- `GET/POST/PATCH/DELETE /api/v1/admin/news/categories`
- `GET/POST/PATCH/DELETE /api/v1/admin/news/tags`

### 8.3 Reglas

- Páginas usan `section` de un catálogo conocido (`institucional`, `transparencia`, `atencion`, `participa`, `planes`, `datos-abiertos`, `politicas`); se valida contra una constante y se permite `otra` como texto libre.
- Noticias exigen al menos una categoría.
- Las categorías y etiquetas se normalizan a kebab-case y son únicas entre no eliminadas.
- `publishedAt` por defecto es ahora; si es futura, el contenido queda programado.
- La vista previa devuelve el contenido completo aunque esté programado; no permite contenido eliminado.
- Al cambiar slug se crea 301 y se conserva la URL anterior.
- Al eliminar, se conserva la URL y se elimina de búsqueda.
- Al restaurar, se valida la reserva de URL.
- La publicación, actualización, eliminación y restauración encolan revalidación.
- RSS usa las 50 noticias publicadas más recientes; XML escapado; `Cache-Control: public, max-age=300`.
- Los listados públicos excluyen programados, eliminados y sin categoría.
- La búsqueda de noticias se sincroniza con categorías y etiquetas mediante triggers.

### 8.4 Tareas atómicas

- [ ] Crear contratos de páginas, noticias, categorías y etiquetas.
- [ ] Implementar CRUD administrativo de páginas.
- [ ] Implementar CRUD administrativo de noticias, categorías y etiquetas.
- [ ] Implementar publicación programada y vista previa.
- [ ] Implementar cambio de slug con 301.
- [ ] Implementar borrado lógico y restauración.
- [ ] Implementar listados y detalles públicos.
- [ ] Implementar RSS.
- [ ] Encolar revalidación en cada mutación.
- [ ] Extender triggers de búsqueda para categorías y etiquetas.
- [ ] Agregar pruebas unitarias de slug, fechas y RSS.
- [ ] Agregar pruebas de integración de CRUD, programación, 301, restauración y búsqueda.

### 8.5 Pruebas mínimas

- Crear página y consultar por slug.
- Página programada no aparece en público ni búsqueda.
- Vista previa funciona para programada.
- Cambio de slug responde 301 y la URL anterior queda reservada.
- Restauración con URL reasignada responde 409.
- Noticia sin categoría responde 422.
- RSS devuelve XML válido y solo publicadas.
- Eliminar noticia la quita de búsqueda.
- Revalidación se encola en publicación y borrado.

### 8.6 Cobertura EARS

RF-F3-73 a RF-F3-92.

## 9. T3.5 — Menús, Configuración, Redirecciones, Eventos, FAQ y Galerías

<a id="t35"></a>

### 9.1 Archivos

```text
apps/api/src/modules/menus/
apps/api/src/modules/settings/
apps/api/src/modules/redirects/
apps/api/src/modules/events/
apps/api/src/modules/faqs/
apps/api/src/modules/galleries/
packages/contracts/src/content/
```

### 9.2 Endpoints

- `GET/POST/PATCH/DELETE /api/v1/admin/menus` y `/api/v1/admin/menus/:id`
- `POST /api/v1/admin/menus/:id/items`
- `PATCH/DELETE /api/v1/admin/menus/:id/items/:itemId`
- `PUT /api/v1/admin/menus/:id/items/order`
- `GET /api/v1/menus/:location`
- `GET /api/v1/admin/settings`
- `PUT /api/v1/admin/settings/:key`
- `GET /api/v1/settings/public`
- `GET/POST/PATCH/DELETE /api/v1/admin/redirects` y `/api/v1/admin/redirects/:id`
- `GET/POST/PATCH/DELETE /api/v1/admin/events` y `/api/v1/admin/events/:id`
- `GET /api/v1/events`
- `GET /api/v1/events/:slug`
- `GET/POST/PATCH/DELETE /api/v1/admin/faqs` y `/api/v1/admin/faqs/:id`
- `GET /api/v1/faqs`
- `GET/POST/PATCH/DELETE /api/v1/admin/galleries` y `/api/v1/admin/galleries/:id`
- `POST/DELETE /api/v1/admin/galleries/:id/items`
- `GET /api/v1/galleries`
- `GET /api/v1/galleries/:slug`

### 9.3 Reglas

- Menús: ubicación `header`, `footer`, `sidebar` u `other`; slug único.
- Ítems: padre del mismo menú; sin ciclos; posición entera; `visible` booleano.
- Enlaces internos validados contra `url_registry` o rutas base (`/`, `/noticias`, `/transparencia`, `/atencion`, `/participa`, `/datos-abiertos`, `/busqueda`).
- Enlaces externos solo `http`/`https`; se advierte si usan HTTP.
- Configuración: solo claves conocidas; tipos validados; `scope` público/privado; no se eliminan claves esenciales.
- Configuración pública devuelve solo `scope = 'public'`; no expone `site.maintenance.enabled` ni `pqrsd.retention_years`.
- Redirecciones: origen empieza por `/`; destino ruta interna o URL; sin autorreferencia ni ciclos; códigos 301/302/308; origen no puede ser una URL canónica de contenido.
- Eventos: `startAt` obligatorio; `endAt` opcional >= `startAt`; `allDay`; URL virtual `http`/`https`.
- FAQ: categoría y posición; respuesta enriquecida saneada.
- Galerías: slug único; elementos con `mediaId` de tipo imagen y `altText` obligatorio si son informativos.
- Listados públicos ordenados por fecha o posición según el recurso.
- Borrado lógico y restauración donde aplique.

### 9.4 Tareas atómicas

- [ ] Crear contratos de menús, configuración, redirecciones, eventos, FAQ y galerías.
- [ ] Implementar CRUD y árbol de menús con validación de ciclos.
- [ ] Implementar configuración pública/privada y validación de tipos.
- [ ] Implementar redirecciones con validación de ciclos y URLs.
- [ ] Implementar eventos, FAQ y galerías con reglas de validación.
- [ ] Implementar listados públicos y detalles.
- [ ] Implementar borrado lógico y restauración.
- [ ] Sincronizar búsqueda de eventos, FAQ y galerías.
- [ ] Agregar pruebas unitarias de ciclos, URLs y configuración.
- [ ] Agregar pruebas de integración de CRUD y listados públicos.

### 9.5 Pruebas mínimas

- Menú con ciclo responde 409.
- Ítem con padre de otro menú responde 422.
- Enlace interno inexistente responde 422.
- Configuración privada no aparece en público.
- Redirección autorreferente o cíclica responde 409.
- Evento con fin anterior responde 422.
- FAQ duplicada por categoría y posición se ordena correctamente.
- Galería sin alt responde 422.
- Eliminar menú con hijos responde 409.

### 9.6 Cobertura EARS

RF-F3-93 a RF-F3-114.

## 10. T3.6 — Transparencia, Normatividad y Contratación

<a id="t36"></a>

### 10.1 Archivos

```text
apps/api/src/modules/transparency/
apps/api/src/modules/norms/
apps/api/src/modules/contracts/
packages/contracts/src/mission/transparency.ts
packages/contracts/src/mission/norms.ts
packages/contracts/src/mission/contracts.ts
```

### 10.2 Endpoints

- `GET /api/v1/transparency`
- `GET /api/v1/transparency/:code`
- `GET /api/v1/admin/transparency/sections`
- `PATCH /api/v1/admin/transparency/sections/:id`
- `GET/POST/DELETE /api/v1/admin/transparency/items`
- `GET/POST/PATCH/DELETE /api/v1/admin/norms` y `/api/v1/admin/norms/:id`
- `GET /api/v1/norms`
- `GET /api/v1/norms/:slug`
- `GET/POST /api/v1/admin/norm-comments`
- `PATCH /api/v1/admin/norm-comments/:id`
- `POST /api/v1/norm-comments`
- `GET /api/v1/norms/:slug/comments`
- `GET/POST/PATCH/DELETE /api/v1/admin/contracts` y `/api/v1/admin/contracts/:id`
- `POST/DELETE /api/v1/admin/contracts/:id/documents`
- `GET /api/v1/contracts`
- `GET /api/v1/contracts/:slug`

### 10.3 Reglas

- Las 10 secciones se leen del seed; no se crean ni eliminan; se actualizan nombre, descripción, no aplicable y justificación.
- Una sección no aplicable exige justificación no vacía.
- Un ítem de Transparencia valida que el contenido exista, no esté eliminado y sea de un tipo permitido (`page`, `document`, `norm`, `contract`, `plan`, `report`, `project`, `dataset`).
- La landing devuelve secciones con conteo de ítems y últimos tres contenidos.
- Normas: tipo, número, año 1900–2100, entidad, epígrafe, resumen, vigencia, fecha, enlace oficial, medio y slug; unicidad tipo+número+año.
- Comentarios normativos: proyecto con periodo; comentario con `parentId`, nombre, correo y cuerpo; estado pendiente; moderación aprobado/rechazado.
- Comentarios solo durante el periodo; un comentario aprobado es público; rechazado no.
- Contratos: número único, valor numérico no negativo, estado permitido, enlace SECOP `http`/`https`.
- Documentos contractuales: medio de tipo documento; se eliminan lógicamente.
- Normas, contratos y comentarios aprobados se sincronizan con búsqueda.
- Borrado lógico y restauración en normas y contratos.

### 10.4 Tareas atómicas

- [ ] Crear contratos de Transparencia, normas y contratos.
- [ ] Implementar landing y detalle de secciones.
- [ ] Implementar actualización de secciones y validación de no aplicable.
- [ ] Implementar asociación y orden de ítems de Transparencia.
- [ ] Implementar CRUD de normas con unicidad y 301.
- [ ] Implementar proyectos normativos y comentarios con moderación.
- [ ] Implementar CRUD de contratos y documentos contractuales.
- [ ] Sincronizar búsqueda de normas, contratos y secciones.
- [ ] Agregar pruebas unitarias de validaciones y periodos.
- [ ] Agregar pruebas de integración de flujos y moderación.

### 10.5 Pruebas mínimas

- Landing devuelve 10 secciones.
- Sección no aplicable sin justificación responde 422.
- Ítem con contenido eliminado responde 422.
- Norma duplicada por tipo/número/año responde 409.
- Comentario fuera de periodo responde 409.
- Comentario pendiente no es público; aprobado sí.
- Contrato duplicado responde 409.
- Enlace SECOP inválido responde 422.
- Documento contractual se asocia y se elimina lógicamente.

### 10.6 Cobertura EARS

RF-F3-115 a RF-F3-138.

## 11. T3.7 — Planeación, Presupuesto, Informes, Proyectos y Datos Abiertos

<a id="t37"></a>

### 11.1 Archivos

```text
apps/api/src/modules/plans/
apps/api/src/modules/budgets/
apps/api/src/modules/reports/
apps/api/src/modules/projects/
apps/api/src/modules/datasets/
packages/contracts/src/mission/
```

### 11.2 Endpoints

- `GET/POST/PATCH/DELETE /api/v1/admin/plans` y `/api/v1/admin/plans/:id`
- `GET /api/v1/plans`, `GET /api/v1/plans/:slug`
- `GET/POST/PATCH/DELETE /api/v1/admin/budgets` y `/api/v1/admin/budgets/:id`
- `POST/PATCH/DELETE /api/v1/admin/budgets/:id/items`
- `GET /api/v1/budgets`, `GET /api/v1/budgets/:year`
- `GET/POST/PATCH/DELETE /api/v1/admin/reports` y `/api/v1/admin/reports/:id`
- `GET /api/v1/reports`, `GET /api/v1/reports/:slug`
- `GET/POST/PATCH/DELETE /api/v1/admin/projects` y `/api/v1/admin/projects/:id`
- `GET /api/v1/projects`, `GET /api/v1/projects/:slug`
- `GET/POST/PATCH/DELETE /api/v1/admin/datasets` y `/api/v1/admin/datasets/:id`
- `POST/PATCH/DELETE /api/v1/admin/datasets/:id/resources`
- `GET /api/v1/datasets`, `GET /api/v1/datasets/:slug`

### 11.3 Reglas

- Planes: tipo permitido, periodo, vigencia, medio, slug; 301 al cambiar slug.
- Presupuestos: año único; rubros con código único por presupuesto; categoría ingreso/gasto; totales calculados desde rubros; si el request envía totales, deben coincidir con la suma.
- Informes: tipo permitido, título, fecha, medio, slug.
- Proyectos: estado permitido, fechas coherentes, presupuesto no negativo, medio.
- Datasets: formatos como arreglo, licencia, fecha, enlace datos.gov.co; recursos con nombre, formato y archivo o enlace.
- Todos los listados públicos excluyen eliminados y ordenan por fecha descendente.
- Sincronizar búsqueda de planes, informes, proyectos, presupuestos (por año) y datasets.
- Los totales de presupuesto se devuelven como string decimal para evitar pérdida de precisión.

### 11.4 Tareas atómicas

- [ ] Crear contratos de planes, presupuestos, informes, proyectos y datasets.
- [ ] Implementar CRUD de planes, informes y proyectos.
- [ ] Implementar CRUD de presupuestos y rubros con validación de totales.
- [ ] Implementar CRUD de datasets y recursos.
- [ ] Implementar listados públicos, filtros y detalles.
- [ ] Implementar 301, borrado lógico y restauración.
- [ ] Extender triggers de búsqueda para planes e informes.
- [ ] Agregar pruebas unitarias de totales y validaciones.
- [ ] Agregar pruebas de integración de CRUD, filtros y búsqueda.

### 11.5 Pruebas mínimas

- Presupuesto con año duplicado responde 409.
- Rubro duplicado en el mismo presupuesto responde 409.
- Totales que no coinciden responden 422.
- Dataset sin licencia responde 422.
- Recurso sin archivo ni enlace responde 422.
- Proyecto con fin anterior responde 422.
- Listados públicos solo devuelven no eliminados.
- Plan e informe aparecen en búsqueda.

### 11.6 Cobertura EARS

RF-F3-139 a RF-F3-157.

## 12. T3.8 — Búsqueda

<a id="t38"></a>

### 12.1 Archivos

```text
apps/api/src/modules/search/
apps/api/src/core/search/query.ts
packages/contracts/src/search/
```

### 12.2 Endpoint

- `GET /api/v1/search`

### 12.3 Reglas

- Query params: `q`, `type`, `section`, `category`, `year`, `from`, `to`, `page`, `pageSize`.
- `q` mínimo 2 caracteres si no hay filtros; si hay filtros, puede omitirse.
- `page` por defecto 1; `pageSize` por defecto 20, máximo 100.
- `type` acepta múltiples valores separados por coma.
- Orden: `ts_rank_cd` descendente, luego `published_at` descendente, luego `title`.
- Si no hay resultados por `tsquery`, reintentar con `similarity(title || summary || body_text, q) > 0.2`.
- Facetas: type, section, category, year con conteos.
- Resultados: id, tipo, título, resumen, URL, fecha, categoría, sección y fragmento resaltado.
- El resumen se recorta a 300 caracteres; el fragmento usa `ts_headline` y se sanea.
- Solo contenido público: `published_at is null or published_at <= now()` y no eliminado.
- Se excluyen medios privados, PQRSD, auditoría, usuarios y configuración privada.
- Rate limit: 30 solicitudes por IP cada 60 segundos, configurado en T3.12.
- Respuesta vacía: total 0, facets vacías, arrays vacíos.

### 12.4 Tareas atómicas

- [ ] Crear contratos de búsqueda y facetas.
- [ ] Implementar consulta SQL parametrizada con `websearch_to_tsquery`.
- [ ] Implementar fallback `pg_trgm` y `unaccent`.
- [ ] Implementar filtros y facetas.
- [ ] Implementar paginación y orden.
- [ ] Implementar resaltado saneado.
- [ ] Excluir contenido programado, eliminado y privado.
- [ ] Integrar rate limit de T3.12.
- [ ] Agregar pruebas unitarias de parseo de filtros.
- [ ] Agregar pruebas de integración de relevancia, filtros y facetas.

### 12.5 Pruebas mínimas

- Búsqueda por palabra devuelve páginas, noticias y documentos.
- Filtro por tipo y sección funciona.
- Facetas devuelven conteos correctos.
- Contenido programado no aparece.
- Contenido eliminado no aparece.
- Sin coincidencia exacta, `pg_trgm` encuentra aproximados.
- `q` de 1 carácter sin filtros responde 422.
- `pageSize` 101 responde 422.
- Resultado vacío responde 200 con total 0.
- El fragmento resaltado no contiene HTML peligroso.

### 12.6 Cobertura EARS

RF-F3-158 a RF-F3-172.

## 13. T3.10 — PQRSD Público

<a id="t310"></a>

### 13.1 Archivos

```text
apps/api/src/modules/pqrsd/
│   ├── pqrsd-public.routes.ts
│   ├── pqrsd-public.controller.ts
│   ├── pqrsd-public.service.ts
│   ├── pqrsd.repository.ts
│   ├── pqrsd.schemas.ts
│   ├── pqrsd.mapper.ts
│   └── pqrsd.errors.ts
apps/api/src/core/pqrsd/business-days.ts
apps/api/src/core/pqrsd/deadlines.ts
apps/api/src/core/pqrsd/radicado.ts
packages/contracts/src/pqrsd/
```

### 13.2 Endpoints

- `POST /api/v1/pqrsd`
- `GET /api/v1/pqrsd/:radicado`
- `GET /api/v1/pqrsd/:radicado/attachments/:id`

### 13.3 Reglas

- Radicación `multipart/form-data`: `type`, `isAnonymous`, `requesterName`, `requesterDocumentType`, `requesterDocumentNumber`, `requesterEmail`, `requesterPhone`, `requesterAddress`, `subject`, `body`, `consent`, `attachments`.
- Si no es anónima: nombre y correo obligatorios; documento, teléfono y dirección opcionales.
- Si es anónima: no se guardan datos personales; si el request envía datos de contacto, responde 422; se devuelve radicado, código y plazo.
- Asunto 5–150; cuerpo 20–5000; consentimiento obligatorio.
- Tipos: `peticion`, `queja`, `reclamo`, `solicitud_informacion`, `denuncia`, `sugerencia`.
- Plazos: petición 15, información 10, queja/reclamo/denuncia/sugerencia 15 días hábiles.
- `dueAt` se calcula al final del día hábil en America/Bogota y se guarda en UTC.
- Radicado con secuencia por año y transacción; código de consulta de 16 caracteres con alfabeto sin ambigüedad.
- Se insertan request, mensaje inicial `inbound` público, historial `radicada` y adjuntos.
- Los adjuntos usan `media` con visibilidad privada y ruta `pqrsd/`.
- Límite: 3 adjuntos; PDF/JPG/PNG; 10 MB cada uno; total 30 MB.
- Se encola acuse si hay correo; el fallo de correo no revierte la radicación.
- Consulta: radicado + `code`; comparación en tiempo constante; 404 si no coincide.
- La consulta devuelve estado, tipo, asunto, fechas, plazo, respuesta pública, mensajes públicos y adjuntos públicos.
- No devuelve datos personales, notas internas ni tokens.
- Descarga de adjunto exige radicado + código; `Cache-Control: private, no-store`.
- Rate limit: 5 radicaciones por hora por IP; 30 consultas por hora por IP (T3.12).

### 13.4 Tareas atómicas

- [ ] Crear contratos de radicación, recibo y consulta.
- [ ] Implementar cálculo de días hábiles y festivos de Colombia.
- [ ] Implementar plazos por tipo y fecha efectiva.
- [ ] Implementar generación de radicado y código de consulta.
- [ ] Implementar radicación transaccional con mensaje, historial y adjuntos.
- [ ] Implementar validación de anonimato y datos de contacto.
- [ ] Implementar carga de adjuntos con validación y visibilidad privada.
- [ ] Encolar acuse de recibo.
- [ ] Implementar consulta por radicado y código.
- [ ] Implementar descarga de adjuntos públicos.
- [ ] Integrar rate limit de T3.12.
- [ ] Agregar pruebas unitarias de días hábiles, festivos, plazos y radicado.
- [ ] Agregar pruebas de integración de radicación, anonimato, consulta y adjuntos.

### 13.5 Pruebas mínimas

- Radicación válida devuelve radicado, código y plazo.
- Radicación anónima no guarda datos personales.
- Radicación identificada sin nombre o correo responde 422.
- Tipo inválido responde 422.
- Asunto o cuerpo fuera de rango responde 422.
- Sin consentimiento responde 422.
- Cuarto adjunto responde 422; archivo de 11 MB responde 413.
- Radicado sigue secuencia por año.
- Consulta con código incorrecto responde 404.
- Consulta no expone datos personales ni notas internas.
- Descarga de adjunto sin código responde 404.
- Acuse se encola cuando hay correo.

### 13.6 Cobertura EARS

RF-F3-193 a RF-F3-215.

## 14. T3.11 — PQRSD Administrativo

<a id="t311"></a>

### 14.1 Archivos

```text
apps/api/src/modules/pqrsd/
│   ├── pqrsd-admin.routes.ts
│   ├── pqrsd-admin.controller.ts
│   ├── pqrsd-admin.service.ts
│   ├── pqrsd.repository.ts
│   ├── pqrsd-reports.service.ts
│   └── pqrsd-csv.ts
packages/contracts/src/pqrsd/
```

### 14.2 Endpoints

- `GET /api/v1/admin/pqrsd`
- `GET /api/v1/admin/pqrsd/:id`
- `POST /api/v1/admin/pqrsd/:id/assign`
- `POST /api/v1/admin/pqrsd/:id/messages`
- `POST /api/v1/admin/pqrsd/:id/status`
- `POST /api/v1/admin/pqrsd/:id/extension`
- `GET /api/v1/admin/pqrsd/:id/attachments/:attachmentId`
- `GET /api/v1/admin/pqrsd/reports`
- `GET /api/v1/admin/pqrsd/reports/export.csv`

### 14.3 Reglas

- Bandeja: filtros `status`, `type`, `assignedTo`, `dueBefore`, `from`, `to`, `q` (radicado, correo, asunto), paginación; orden por plazo ascendente.
- Detalle: datos del solicitante, mensajes públicos e internos, historial, asignaciones y adjuntos.
- Asignación: usuario activo con permiso `pqrsd:write`; actualiza `assignedTo`, `assignedAt` y estado `asignada` si estaba `radicada`; registra historial y auditoría.
- Mensaje público: `visibility = 'public'`; si es la primera respuesta, cambia a `respondida`, setea `respondedAt` y encola correo al ciudadano.
- Mensaje interno: `visibility = 'internal'`; no cambia estado ni notifica.
- Cierre: solo desde `respondida` o `vencida`; exige al menos un mensaje público; setea `closedAt` y `cerrada`.
- Transiciones permitidas:
  - `radicada` → `asignada`, `en_tramite`
  - `asignada` → `en_tramite`, `respondida`
  - `en_tramite` → `respondida`
  - `vencida` → `respondida`, `cerrada`
  - `respondida` → `cerrada`
- `vencida` solo la asigna el job; el administrador puede responder o cerrar.
- Prórroga: una sola vez, antes del vencimiento efectivo, razón 10–500, días = `ceil(plazoInicial / 2)` con máximo 15; setea `extendedDueAt`, `extensionReason`, `extensionCount = 1`; registra historial y auditoría; notifica al ciudadano si hay correo.
- Reportes: totales por tipo y estado, vencidas, promedio de días hábiles de respuesta, rango de fechas; opcional persistir snapshot trimestral en `pqrsd_reports`.
- CSV: UTF-8 con BOM, coma, encabezados en español, columnas `radicado`, `tipo`, `estado`, `asunto`, `recibido`, `vence`, `respondido`, `cerrado`, `responsable`, `canal`, `dias_habiles`; máximo 10000 filas; sin cuerpo, notas ni tokens; audita `pqrsd.exported`.
- Descarga de adjuntos administrativos exige `pqrsd:read`; `Cache-Control: private, no-store`.
- Privacidad: datos personales solo en el detalle administrativo; auditoría usa radicado e identificadores, no correo ni documento.

### 14.4 Tareas atómicas

- [ ] Crear contratos de bandeja, detalle, asignación, mensaje, estado, prórroga y reportes.
- [ ] Implementar bandeja con filtros y paginación.
- [ ] Implementar detalle con mensajes, historial, asignaciones y adjuntos.
- [ ] Implementar asignación y validación de usuario activo.
- [ ] Implementar mensajes públicos e internos.
- [ ] Implementar máquina de estados y cierre con respuesta.
- [ ] Implementar prórroga única con límite legal.
- [ ] Implementar reportes y snapshot trimestral.
- [ ] Implementar exportación CSV con BOM y auditoría.
- [ ] Implementar descarga administrativa de adjuntos.
- [ ] Integrar notificaciones de respuesta y prórroga con T3.9.
- [ ] Agregar pruebas unitarias de transiciones, prórroga y CSV.
- [ ] Agregar pruebas de integración de bandeja, respuesta, cierre y exportación.

### 14.5 Pruebas mínimas

- Bandeja filtra por estado, tipo, responsable y plazo.
- Asignación cambia estado e historial.
- Mensaje público cambia a respondida y encola correo.
- Mensaje interno no cambia estado ni se muestra al ciudadano.
- Cierre sin respuesta responde 409.
- Transición inválida responde 409.
- Prórroga válida actualiza plazo efectivo.
- Segunda prórroga responde 409.
- Prórroga después del vencimiento responde 409.
- Prórroga mayor al máximo responde 422.
- Reportes devuelven totales correctos.
- CSV tiene BOM, encabezados y no incluye cuerpo ni notas.
- Exportación sin permiso responde 403.
- Adjunto administrativo sin permiso responde 403.

### 14.6 Cobertura EARS

RF-F3-216 a RF-F3-243.

## 15. T3.12 — Seguridad de API

<a id="t312"></a>

### 15.1 Referencia

La fuente autoritativa es [T3.12-seguridad-api.spec.md](./T3.12-seguridad-api.spec.md) y [T3.12-seguridad-api.plan.md](./T3.12-seguridad-api.plan.md).

### 15.2 Integración en la Fase 3

- Implementar T3.12 después de T3.11 y antes de T3.13.
- Aplicar `sanitize.ts` en todos los servicios que reciben HTML enriquecido.
- Aplicar rate limit de búsqueda: 30 solicitudes por IP cada 60 segundos.
- Aplicar rate limit de radicación: 5 por hora por IP.
- Aplicar rate limit de consulta PQRSD: 30 por hora por IP.
- Mantener `/api/health` y `/api/health/ready` exentos del límite general.
- Aplicar CSRF y validación de origen a todas las mutaciones de `/api/v1`.
- El BFF de revalidación es servidor-servidor: usa `Origin` permitido y secreto; no usa CSRF de doble cookie.
- Resend es salida; no requiere CSRF.
- No habilitar CORS.
- Mantener el formato uniforme de error en `/api/v1`.
- Actualizar `TASKS.md`: T3.12 pasa de `Bloqueada` a `Pendiente` al cerrar T3.11.

### 15.3 Tareas atómicas

- [ ] Verificar el plan de T3.12 contra los módulos implementados.
- [ ] Integrar saneador en todos los módulos de contenido.
- [ ] Configurar límites de búsqueda y PQRSD.
- [ ] Aplicar CSRF, origen y cabeceras a las rutas nuevas.
- [ ] Verificar que las rutas públicas de solo lectura no exijan CSRF.
- [ ] Agregar pruebas de seguridad de borde y sanitización.
- [ ] Actualizar la evidencia de T3.12.

### 15.4 Cobertura EARS

RF-F3-244 a RF-F3-250, además de los RF de T3.12.

## 16. T3.13 — OpenAPI, Contratos y Pruebas

<a id="t313"></a>

### 16.1 Archivos

```text
apps/api/src/modules/openapi/
│   ├── openapi.routes.ts
│   ├── openapi.controller.ts
│   ├── registry.ts
│   └── document.ts
apps/api/src/modules/openapi/openapi.test.ts
apps/api/src/openapi.integration.test.ts
```

### 16.2 Endpoint

- `GET /api/openapi.json`

### 16.3 Reglas

- `zod-openapi` registra esquemas y rutas.
- `registry.ts` registra todos los contratos de `@cpgmae/contracts`.
- `document.ts` construye el documento con `info`, `servers`, `tags`, `components`, `securitySchemes` y ejemplos.
- El documento es público y no contiene secretos ni datos personales.
- Todas las rutas de `/api/v1`, `/api/auth/*`, `/api/health` y `/api/health/ready` aparecen documentadas; las de Better Auth se documentan con su esquema de cookie.
- Los errores usan el esquema uniforme.
- `response-validation.ts` se activa en pruebas y desarrollo.
- Las pruebas de contrato validan request, response y OpenAPI.
- El documento se compara con un snapshot versionado.
- Agregar script `openapi:check` en `apps/api/package.json` y en la raíz.
- `TASKS.md` enlaza T3.13 a este maestro.

### 16.4 Tareas atómicas

- [ ] Instalar `zod-openapi` y registrarlo en el catálogo.
- [ ] Crear el registro de esquemas y rutas.
- [ ] Documentar seguridad, paginación, errores y ejemplos.
- [ ] Publicar `/api/openapi.json`.
- [ ] Activar validación de respuesta en pruebas y desarrollo.
- [ ] Agregar pruebas de contrato por módulo.
- [ ] Agregar snapshot del documento OpenAPI.
- [ ] Agregar `openapi:check` y documentarlo.
- [ ] Verificar que ninguna ruta quede sin contrato.
- [ ] Actualizar `docs/pruebas.md` y `README.md`.

### 16.5 Pruebas mínimas

- `/api/openapi.json` responde 200 y es JSON válido.
- El documento incluye todas las rutas de la Fase 3.
- Cada ruta tiene request/response documentados.
- Un cambio incompatible en un contrato falla la prueba.
- El documento no contiene tokens, claves ni correos reales.
- La validación de respuesta detecta un campo faltante en desarrollo.

### 16.6 Cobertura EARS

RF-F3-251 a RF-F3-260.

## 17. Matriz de Cobertura EARS

| Tarea | Requisitos | Módulos principales                     |
| :---- | :--------- | :-------------------------------------- |
| T3.2  | 21–44      | users, roles, permissions, audit        |
| T3.3  | 45–72      | media, documents, core/files            |
| T3.9  | 173–192    | jobs, core/email, worker                |
| T3.4  | 73–92      | pages, news                             |
| T3.5  | 93–114     | menus, settings, redirects, events, faq, galleries |
| T3.6  | 115–138    | transparency, norms, contracts          |
| T3.7  | 139–157    | plans, budgets, reports, projects, datasets |
| T3.8  | 158–172    | search                                  |
| T3.10 | 193–215    | pqrsd público                           |
| T3.11 | 216–243    | pqrsd administrativo                    |
| T3.12 | 244–250    | security                                |
| T3.13 | 251–260    | openapi                                 |

## 18. Pruebas y Cobertura

### 18.1 Unitarias

- Normalización de slugs, URLs, fechas y paginación.
- Validaciones de contratos.
- Cálculo de días hábiles, festivos, plazos y prórrogas.
- Generación de radicado y código de consulta.
- Sanitización y texto plano.
- Validación de archivos, checksum y miniaturas con Sharp.
- Máquina de estados PQRSD.
- Renderizado de plantillas de correo.
- Parseo de filtros de búsqueda.
- Documento OpenAPI.

### 18.2 Integración con PostgreSQL

- CRUD y protecciones de usuarios, roles y permisos.
- Auditoría inmutable.
- Carga y descarga de medios y documentos.
- Versiones y restauración.
- Páginas y noticias programadas, 301 y revalidación.
- Menús, configuración, redirecciones, eventos, FAQ y galerías.
- Transparencia, normas, comentarios y contratos.
- Planes, presupuestos, informes, proyectos y datasets.
- Búsqueda con facetas y filtros.
- Radicación, consulta y adjuntos PQRSD.
- Bandeja, transiciones, prórroga, reportes y CSV.
- Cola de correo y limpiezas con pg-boss en `cpgmae_test`.

### 18.3 Contrato y OpenAPI

- Cada endpoint valida request con el esquema compartido.
- Cada respuesta se valida con el esquema compartido en pruebas.
- El documento OpenAPI se compara con snapshot.
- Un cambio incompatible falla la suite.
- Los errores de validación conservan el formato uniforme.

### 18.4 Datos de prueba

- Fixtures de desarrollo ampliados en T2.6 y reutilizados.
- Factories por dominio en `apps/api/src/db/test/factories/`.
- No se usan datos personales reales.
- No se usan servicios externos; Resend se simula con un adaptador falso.
- Los archivos de prueba se crean en un directorio temporal y se eliminan al terminar.
- Las pruebas de integración se ejecutan dentro de transacciones revertidas, salvo las que prueban jobs, que usan limpieza explícita.

### 18.5 Cobertura

- Umbral global existente: 80 % en líneas, funciones, ramas y sentencias.
- Se excluyen de cobertura los adaptadores de infraestructura que solo delegan: `resend-email-service.ts`, `media-storage.ts`, `boss.ts` y `openapi/registry.ts`, con justificación en `docs/pruebas.md`.
- Los servicios, contratos, utilidades y reglas de negocio se cubren con pruebas unitarias.
- Los módulos con base de datos se cubren con integración.

## 19. Riesgos y Mitigaciones

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| Cálculo de festivos incorrecto | Alto | Pruebas con años conocidos, tabla de festivos fijos y algoritmo Emiliani; revisión con la entidad. |
| PQRSD sin respuesta dentro del plazo | Alto | Job diario, alerta interna, filtros de vencimiento y dashboard en T5. |
| Archivos maliciosos | Alto | Validación de firma, allowlist, límites, almacenamiento fuera de público y descarga controlada. |
| Pérdida de archivos al fallar la transacción | Medio | Escritura temporal, limpieza en error y verificación de checksum. |
| Duplicidad de correos | Medio | Clave de idempotencia y registro `email_deliveries`. |
| Fuga de datos personales en logs o auditoría | Alto | Enmascarado, pruebas de logs y revisión de eventos. |
| Cambios de contrato entre API y frontend | Alto | Contratos Zod únicos, validación de response y OpenAPI en CI local. |
| Búsqueda con resultados obsoletos | Medio | Triggers, revalidación y pruebas de sincronización. |
| Revalidación caída | Bajo | Encolado con reintentos; la publicación no se bloquea. |
| Migración `0007` mal aplicada | Medio | Revisión del SQL, respaldo previo y pruebas en `cpgmae_test`. |
| Rol de sistema eliminado por error | Alto | Protecciones en servicio y base; pruebas negativas. |
| Confusión entre radicado y código | Medio | Formato distinguible, comparación en tiempo constante y 404 genérico. |
| OpenAPI desactualizado | Medio | Registro obligatorio por ruta y snapshot en pruebas. |
| Worker detenido | Medio | Jobs persistentes, healthcheck en fase 8 y alertas. |

## 20. Verificación

Antes de cerrar cada tarea:

```bash
pnpm --filter @cpgmae/api lint
pnpm --filter @cpgmae/api typecheck
pnpm --filter @cpgmae/api test
pnpm --filter @cpgmae/api test:integration
pnpm format:check
```

Antes de cerrar la fase:

```bash
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm test:integration
pnpm build
pnpm format:check
pnpm --filter @cpgmae/api openapi:check
```

Verificación funcional mínima:

- [ ] Radicar una PQRSD, consultar su estado y descargar un adjunto con radicado y código.
- [ ] Asignar, responder, prorrogar y cerrar una PQRSD desde la bandeja.
- [ ] Exportar CSV y verificar BOM, encabezados y ausencia de notas internas.
- [ ] Publicar, programar, previsualizar, eliminar y restaurar una página.
- [ ] Cambiar un slug y verificar 301.
- [ ] Cargar una imagen y un PDF, verificar miniaturas y descarga.
- [ ] Buscar por texto y filtros, verificar facetas y exclusión de programados.
- [ ] Crear un rol, asignar permisos y verificar acceso.
- [ ] Verificar que el worker procesa correo, vencimiento y revalidación.
- [ ] Abrir `/api/openapi.json` y verificar todas las rutas.
- [ ] Revisar que no se creó commit ni push sin autorización.

## 21. Dudas Abiertas

- [ ] [NECESITA ACLARACIÓN] Dominio verificado y remitente de Resend.
- [ ] [NECESITA ACLARACIÓN] Retención de 5 años y anonimización de PQRSD.
- [ ] [NECESITA ACLARACIÓN] Confirmación de plazos legales y calendario de festivos.
- [ ] [NECESITA ACLARACIÓN] Radicación anónima de denuncias.
- [ ] [NECESITA ACLARACIÓN] Formato CSV (UTF-8 con BOM, coma, encabezados en español).
- [ ] [NECESITA ACLARACIÓN] MFA solo para `admin` o para todos los roles administrativos.
- [ ] [NECESITA ACLARACIÓN] DOCX/XLSX como únicos formatos de Office.
- [ ] [NECESITA ACLARACIÓN] Descarga pública de adjuntos PQRSD o solo metadatos.
