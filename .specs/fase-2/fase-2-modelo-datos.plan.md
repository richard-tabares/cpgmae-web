# Plan de Implementación: Fase 2 — Modelo de datos completo

**Spec de referencia:** `.specs/fase-2/fase-2-modelo-datos.spec.md`
**Fase:** 2 — Base de datos.
**Depende de:** T1.4 — Entorno local y PostgreSQL; T1.7 — Bootstrap de la API; T2.1 — Esquema base, migraciones y seed.
**Cubre:** revisión de T2.1 y ejecución de T2.2, T2.3, T2.4, T2.5 y T2.6.
**Estado:** implementado y validado. Evidencia: [fase-2-modelo-datos-validacion](./fase-2-modelo-datos-validacion.md).

## Decisiones acordadas

- El modelo cubre contenido, información misional, PQRSD, búsqueda e integridad, y catálogos.
- Se conserva T2.1 como línea base; la revisión no cambia autenticación, seguridad ni auditoría.
- **Sin revisiones de páginas ni noticias y sin flujo editorial.** El administrador publica directamente.
- **Sin columna `status` editorial.** El contenido existe o se marca con `deleted_at`.
- **Borrado lógico global** en contenido y auxiliares; prohibido en auth, seguridad, auditoría y PQRSD.
- El cuerpo enriquecido se guarda como **HTML saneado** con su texto plano para búsqueda.
- `media` centraliza binarios y metadatos; documentos y versiones de documento lo referencian.
- La relación con Transparencia es **polimórfica** en `transparency_items`.
- El presupuesto se normaliza en `budgets` + `budget_items`.
- La búsqueda usa una **tabla central `search_documents`** con `tsvector`, `pg_trgm` y `unaccent`.
- La unicidad global de URLs se garantiza con **`url_registry`**.
- El catálogo de roles se mantiene en **`admin` + `system:all`**.
- El seed de T2.6 crea catálogos y fixtures de desarrollo, de forma idempotente.
- **No se crea commit ni push sin autorización explícita.**

## 1. Análisis de Brecha y Revisión de T2.1

### 1.1 Estado actual

- T2.1 está implementada y validada: `apps/api/src/db/schema/` contiene `users`, `sessions`, `accounts`, `verifications`, `twoFactor`, `roles`, `permissions`, `rolePermissions`, `userRoles`, `auditLog` y `loginAttempts`.
- Existen tres migraciones: `0000` (esquema inicial), `0001` (trigger `set_updated_at`) y `0002` (inmutabilidad de `audit_log`).
- `apps/api/drizzle.config.ts` apunta a `src/db/schema/index.ts` y escribe en `src/db/migrations`.
- `apps/api/scripts/db/seed.ts` aplica el seed RBAC con `--test`; `apps/api/scripts/db/migrate.ts` aplica migraciones con `--test`.
- `apps/api/vitest.integration.config.ts` ejecuta `src/**/*.integration.test.ts` con `globalSetup` y sin paralelismo.
- `apps/api/src/db/schema/rbac.ts` confirma un único rol `admin` con `system:all` en `rbac-catalog.ts`.
- La API no migra ni siembra al arrancar; el readiness se publica en `/api/health/ready`.

<a id="t21"></a>
### 1.2 Hallazgos de la revisión de T2.1

- **Sin cambios estructurales.** Las tablas de autenticación, seguridad y auditoría no requieren `deleted_at` ni `status`.
- El trigger `set_updated_at` ya cubre las once tablas y se reutilizará en las tablas nuevas.
- La inmutabilidad de `audit_log` se mantiene; no se toca.
- El rol `admin` y `system:all` se conservan; T2.6 no crea roles adicionales.
- Si la auditoría detecta una carencia real, se agrega una migración correctiva `0003` antes de las migraciones de contenido; no se reescriben migraciones ya aplicadas.
- Se documenta en el README y en `docs/` que T2.1 queda absorbida por este maestro sin perder su evidencia histórica.

### 1.3 Estructura objetivo

```text
apps/api/src/db/
├── migrations/
│   ├── 0003_content_schema.sql
│   ├── 0004_mission_schema.sql
│   ├── 0005_pqrsd_schema.sql
│   └── 0006_search_integrity.sql
├── schema/
│   ├── auth.ts
│   ├── audit.ts
│   ├── rbac.ts
│   ├── users.ts
│   ├── content/
│   │   ├── documents.ts
│   │   ├── events.ts
│   │   ├── faqs.ts
│   │   ├── galleries.ts
│   │   ├── media.ts
│   │   ├── menus.ts
│   │   ├── news.ts
│   │   ├── pages.ts
│   │   ├── redirects.ts
│   │   └── settings.ts
│   ├── mission/
│   │   ├── budgets.ts
│   │   ├── contracts.ts
│   │   ├── datasets.ts
│   │   ├── norms.ts
│   │   ├── plans.ts
│   │   ├── projects.ts
│   │   ├── reports.ts
│   │   └── transparency.ts
│   ├── pqrsd/
│   │   ├── attachments.ts
│   │   ├── messages.ts
│   │   ├── requests.ts
│   │   ├── reports.ts
│   │   └── workflow.ts
│   ├── search/
│   │   ├── search-documents.ts
│   │   └── url-registry.ts
│   ├── relations/
│   │   ├── content.ts
│   │   ├── mission.ts
│   │   └── pqrsd.ts
│   ├── relations.ts
│   └── index.ts
└── seed/
    ├── catalogs/
    │   ├── settings.ts
    │   ├── transparency-sections.ts
    │   └── index.ts
    ├── fixtures/
    │   ├── content.ts
    │   ├── mission.ts
    │   ├── pqrsd.ts
    │   └── index.ts
    ├── seed-catalogs.ts
    ├── seed-fixtures.ts
    ├── seed-rbac.ts
    └── ...archivos existentes
```

`apps/api/src/db/schema/index.ts` reexporta los nuevos barrels. `drizzle-kit` sigue apuntando a `index.ts`, por lo que no cambia la configuración.

### 1.4 Convenciones globales

- **Nombres:** columnas y tablas en `snake_case`; propiedades Drizzle en `camelCase`; archivos en `kebab-case`.
- **Identificadores:** `uuid('id').primaryKey().default(sql\`uuidv7()\`)`.
- **Fechas:** `timestamp('...', { withTimezone: true })`; UTC; presentación en zona Colombia en la API.
- **Borrado lógico:** `deletedAt: timestamp('deleted_at', { withTimezone: true })`.
- **Dinero:** `numeric('...', { precision: 18, scale: 2 })`.
- **Catálogos:** `text` + `CHECK` en la base y constantes compartidas en TypeScript; se evita `pgEnum` para permitir evolución sin migraciones de tipo.
- **Índices únicos con borrado lógico:** índice parcial `WHERE deleted_at IS NULL` cuando la clave natural deba reutilizarse.
- **Claves foráneas:** `restrict` para catálogos y medios; `cascade` para dependientes internos; `set null` solo cuando el dato pueda quedar huérfano sin pérdida.
- **Saneado:** se aplica en la capa de servicio antes de escribir; la base guarda HTML ya saneado.
- **URLs:** `url_registry.url` es la fuente de verdad y almacena rutas normalizadas que empiezan por `/`.

### 1.5 Orden de dependencias

1. T2.1 (línea base) → `users`.
2. T2.2 `media` y contenido → base para T2.3, T2.4 y T2.5.
3. T2.3 misional → depende de `media` y `users`.
4. T2.4 PQRSD → depende de `media` y `users`.
5. T2.5 búsqueda e integridad → depende de todas las tablas indexables.
6. T2.6 catálogos y seeds → depende de T2.1 y T2.3 (`transparency_sections`).

<a id="t22"></a>
## 2. T2.2 — Esquema de Contenido

### 2.1 `media`

| Columna | Tipo | Nulo | Defecto | Regla |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | No | `uuidv7()` | PK |
| `storage_key` | text | No | — | Único; ruta relativa dentro de `UPLOAD_DIR` |
| `original_name` | text | No | — | Nombre original saneado |
| `mime_type` | text | No | — | MIME validado |
| `extension` | text | No | — | Extensión en minúsculas |
| `size_bytes` | bigint | No | — | `CHECK (size_bytes > 0)` |
| `checksum_sha256` | text | No | — | Índice; advertencia de duplicado |
| `kind` | text | No | — | `CHECK IN ('image','document','video','audio','other')` |
| `width` | integer | Sí | — | Solo imágenes |
| `height` | integer | Sí | — | Solo imágenes |
| `thumbnail_key` | text | Sí | — | Miniatura |
| `alt_text` | text | Sí | — | Obligatorio para imagen informativa |
| `caption` | text | Sí | — | Pie de foto |
| `credit` | text | Sí | — | Crédito |
| `created_at`, `updated_at` | timestamptz | No | `now()` | UTC |
| `deleted_at` | timestamptz | Sí | — | Borrado lógico |

Índices: `media_checksum_sha256_idx`, `media_kind_idx`, `media_deleted_at_idx`.

### 2.2 `documents`

| Columna | Tipo | Nulo | Defecto | Regla |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | No | `uuidv7()` | PK |
| `title` | text | No | — | Obligatorio |
| `slug` | text | No | — | Único `WHERE deleted_at IS NULL` |
| `description` | text | No | — | Obligatorio |
| `document_type` | text | No | — | Catálogo: informe, acuerdo, acta, resolución, circular, otro |
| `publication_date` | date | No | — | Obligatorio |
| `source` | text | Sí | — | Fuente o autor |
| `author` | text | Sí | — | Autor |
| `media_id` | uuid | No | — | FK `media` `restrict` |
| `checksum_sha256` | text | No | — | Checksum de la versión vigente |
| `current_version` | integer | No | `1` | `CHECK (> 0)` |
| `created_at`, `updated_at` | timestamptz | No | `now()` | UTC |
| `deleted_at` | timestamptz | Sí | — | Borrado lógico |

Índices: único parcial `documents_slug_idx`, `documents_publication_date_idx`, `documents_document_type_idx`.

### 2.3 `document_versions`

| Columna | Tipo | Nulo | Defecto | Regla |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | No | `uuidv7()` | PK |
| `document_id` | uuid | No | — | FK `documents` `restrict` |
| `version` | integer | No | — | `CHECK (> 0)` |
| `media_id` | uuid | No | — | FK `media` `restrict` |
| `checksum_sha256` | text | No | — | Obligatorio |
| `notes` | text | Sí | — | Notas de la versión |
| `published_at` | timestamptz | No | `now()` | UTC |
| `created_at`, `updated_at` | timestamptz | No | `now()` | UTC |

Restricción: `UNIQUE (document_id, version)`. Índice: `document_versions_document_id_idx`.

### 2.4 `pages`

| Columna | Tipo | Nulo | Defecto | Regla |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | No | `uuidv7()` | PK |
| `title` | text | No | — | Obligatorio |
| `slug` | text | No | — | Único `WHERE deleted_at IS NULL` |
| `section` | text | No | — | Catálogo: institucional, transparencia, atencion, participa, politica, otra |
| `excerpt` | text | Sí | — | Resumen |
| `body_html` | text | No | — | HTML saneado |
| `body_text` | text | No | — | Texto plano para búsqueda |
| `meta_title` | text | Sí | — | SEO |
| `meta_description` | text | Sí | — | SEO |
| `published_at` | timestamptz | No | `now()` | UTC |
| `created_at`, `updated_at` | timestamptz | No | `now()` | UTC |
| `deleted_at` | timestamptz | Sí | — | Borrado lógico |

Ruta canónica: `/{section}/{slug}`. Índices: único parcial `pages_slug_idx`, `pages_section_idx`, `pages_published_at_idx`.

### 2.5 `news`

| Columna | Tipo | Nulo | Defecto | Regla |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | No | `uuidv7()` | PK |
| `title` | text | No | — | Obligatorio |
| `slug` | text | No | — | Único `WHERE deleted_at IS NULL` |
| `excerpt` | text | Sí | — | Resumen |
| `body_html` | text | No | — | HTML saneado |
| `body_text` | text | No | — | Texto plano |
| `cover_media_id` | uuid | Sí | — | FK `media` `restrict` |
| `author` | text | Sí | — | Autor |
| `source` | text | Sí | — | Fuente |
| `is_featured` | boolean | No | `false` | Destacada en home |
| `published_at` | timestamptz | No | `now()` | UTC |
| `created_at`, `updated_at` | timestamptz | No | `now()` | UTC |
| `deleted_at` | timestamptz | Sí | — | Borrado lógico |

Ruta canónica: `/noticias/{slug}`. Índices: único parcial `news_slug_idx`, `news_published_at_idx`, `news_featured_idx`.

### 2.6 `news_categories` y `news_tags`

`news_categories`: `id`, `name` (no nulo), `slug` (único parcial), `description` (opcional), `created_at`, `updated_at`, `deleted_at`.
`news_tags`: `id`, `name` (no nulo), `slug` (único parcial), `created_at`, `updated_at`, `deleted_at`.

Índices: único parcial por `slug`; índice por `name`.

### 2.7 Relaciones N:N de noticias

`news_category_links`:

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `news_id` | uuid | FK `news` `cascade` |
| `category_id` | uuid | FK `news_categories` `cascade` |
| `position` | integer | Defecto `0` |
| `created_at`, `updated_at` | timestamptz | UTC |

`PRIMARY KEY (news_id, category_id)`; índice `(category_id)`.

`news_tag_links`:

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `news_id` | uuid | FK `news` `cascade` |
| `tag_id` | uuid | FK `news_tags` `cascade` |
| `created_at`, `updated_at` | timestamptz | UTC |

`PRIMARY KEY (news_id, tag_id)`; índice `(tag_id)`.

### 2.8 `galleries` y `gallery_items`

`galleries`: `id`, `title`, `slug` (único parcial), `description` (opcional), `cover_media_id` (FK `media` `restrict`, opcional), `created_at`, `updated_at`, `deleted_at`.

`gallery_items`:

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `gallery_id` | uuid | FK `galleries` `cascade` |
| `media_id` | uuid | FK `media` `restrict` |
| `alt_text` | text | Obligatorio para imágenes informativas |
| `caption` | text | Opcional |
| `credit` | text | Opcional |
| `position` | integer | Defecto `0` |
| `created_at`, `updated_at` | timestamptz | UTC |

Índice `(gallery_id, position)`.

### 2.9 `menus` y `menu_items`

`menus`: `id`, `name`, `slug` (único parcial), `location` (`CHECK IN ('header','footer','sidebar','other')`), `created_at`, `updated_at`, `deleted_at`. Índice `(location)`.

`menu_items`:

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `menu_id` | uuid | FK `menus` `cascade` |
| `parent_id` | uuid | FK `menu_items` `restrict`, opcional |
| `label` | text | Obligatorio |
| `link_type` | text | `CHECK IN ('internal','external')` |
| `url` | text | Obligatorio |
| `target` | text | `CHECK IN ('_self','_blank')`, defecto `_self` |
| `position` | integer | Defecto `0` |
| `visible` | boolean | Defecto `true` |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Restricción: `CHECK (parent_id IS NULL OR parent_id <> id)`. Índice `(menu_id, parent_id, position)`.

### 2.10 `redirects`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `from_path` | text | Único `WHERE deleted_at IS NULL`; ruta normalizada |
| `to_path` | text | Obligatorio; ruta o URL externa |
| `status_code` | integer | Defecto `301`; `CHECK IN (301,302,308)` |
| `reason` | text | Opcional |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Índice único parcial `redirects_from_path_idx`.

### 2.11 `settings`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `key` | text | Único `WHERE deleted_at IS NULL` |
| `value` | jsonb | No nulo |
| `scope` | text | `CHECK IN ('public','private')`, defecto `public` |
| `description` | text | Opcional |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Índice único parcial `settings_key_idx`; índice `(scope)`.

### 2.12 `events`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `title` | text | Obligatorio |
| `slug` | text | Único parcial |
| `description_html` | text | HTML saneado |
| `description_text` | text | Texto plano |
| `start_at` | timestamptz | Obligatorio |
| `end_at` | timestamptz | Opcional |
| `all_day` | boolean | Defecto `false` |
| `location` | text | Opcional |
| `virtual_url` | text | Opcional |
| `cover_media_id` | uuid | FK `media` `restrict`, opcional |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Restricción: `CHECK (end_at IS NULL OR end_at >= start_at)`. Ruta canónica: `/eventos/{slug}`.

### 2.13 `faqs`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `question` | text | Obligatorio |
| `answer_html` | text | HTML saneado |
| `answer_text` | text | Texto plano |
| `category` | text | Obligatorio |
| `position` | integer | Defecto `0` |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Índice `(category, position)`.

### 2.14 Relaciones Drizzle de contenido

- `pages`, `news`, `documents`, `galleries`, `events` → `media` por medio de cobertura o portada.
- `news` → `newsCategoryLinks` y `newsTagLinks` (`many`).
- `newsCategories` → `newsCategoryLinks` (`many`).
- `newsTags` → `newsTagLinks` (`many`).
- `galleries` → `galleryItems` (`many`).
- `menus` → `menuItems` (`many`); `menuItems` → auto-relación `parent`/`children`.
- `documents` → `documentVersions` (`many`).

<a id="t23"></a>
## 3. T2.3 — Esquema Misional

### 3.1 `norms`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `type` | text | Catálogo: ley, decreto, resolución, acuerdo, circular, concepto, otro |
| `number` | text | Obligatorio |
| `year` | integer | `CHECK (year BETWEEN 1900 AND 2100)` |
| `issuing_entity` | text | Obligatorio |
| `epigraph` | text | Obligatorio |
| `summary` | text | Opcional |
| `validity_status` | text | `CHECK IN ('vigente','derogada','modificada','compilada')` |
| `publication_date` | date | Obligatorio |
| `official_url` | text | Opcional |
| `media_id` | uuid | FK `media` `restrict`, opcional |
| `slug` | text | Único parcial |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Restricción: `UNIQUE (type, number, year)`. Ruta canónica: `/normatividad/{slug}`.

### 3.2 `norm_comments`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `norm_id` | uuid | FK `norms` `restrict`, opcional para proyectos |
| `comment_type` | text | `CHECK IN ('proyecto_normativo','comentario')` |
| `title` | text | Opcional |
| `author_name` | text | Opcional |
| `author_email` | text | Opcional |
| `body` | text | Obligatorio |
| `comment_period_start` | date | Opcional |
| `comment_period_end` | date | Opcional |
| `media_id` | uuid | FK `media` `restrict`, opcional |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Índice `(norm_id, created_at)`.

### 3.3 `contracts`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `contract_type` | text | `CHECK IN ('contrato','convenio')` |
| `number` | text | Único parcial |
| `object` | text | Obligatorio |
| `contractor` | text | Obligatorio |
| `contractor_document` | text | Opcional |
| `value` | numeric(18,2) | `CHECK (value >= 0)` |
| `modality` | text | Opcional |
| `start_date` | date | Opcional |
| `end_date` | date | Opcional |
| `status` | text | Catálogo: celebrado, en_ejecucion, terminado, liquidado, otro |
| `secop_url` | text | Opcional |
| `slug` | text | Único parcial |
| `created_at`, `updated_at` | timestamptz | UTC |
| `deleted_at` | timestamptz | Opcional |

Ruta canónica: `/contratacion/{slug}`.

### 3.4 `contract_documents`

`id`, `contract_id` (FK `contracts` `cascade`), `media_id` (FK `media` `restrict`), `document_type` (texto), `title` (texto), `created_at`, `updated_at`, `deleted_at`.
Índice `(contract_id)`.

### 3.5 `projects`

`id`, `name` (obligatorio), `slug` (único parcial), `description_html`, `description_text`, `status` (catálogo), `start_date`, `end_date`, `budget` (numeric), `media_id` (FK `media` `restrict`, opcional), `created_at`, `updated_at`, `deleted_at`.
Ruta canónica: `/planes-y-proyectos/proyectos/{slug}`.

### 3.6 `plans`

`id`, `type` (plan_accion, plan_desarrollo, plan_anticorrupcion, otro), `name`, `period` (texto, p. ej. 2024-2027), `validity_start`, `validity_end`, `media_id` (opcional), `slug` (único parcial), `created_at`, `updated_at`, `deleted_at`.
Ruta canónica: `/planes-y-proyectos/planes/{slug}`.

### 3.7 `reports`

`id`, `type` (informe_gestion, rendicion_cuentas, informe_anual, otro), `title`, `period`, `publication_date`, `media_id` (opcional), `slug` (único parcial), `created_at`, `updated_at`, `deleted_at`.
Ruta canónica: `/planes-y-proyectos/informes/{slug}`.

### 3.8 `budgets` y `budget_items`

`budgets`: `id`, `year` (integer único), `approved_total` (numeric, opcional), `executed_total` (numeric, opcional), `notes`, `created_at`, `updated_at`, `deleted_at`.
`budget_items`: `id`, `budget_id` (FK `budgets` `cascade`), `code` (texto), `name` (texto), `category` (`CHECK IN ('ingreso','gasto')`), `assigned_amount` (numeric, defecto 0), `executed_amount` (numeric, defecto 0), `position`, `created_at`, `updated_at`, `deleted_at`.
Restricción: `UNIQUE (budget_id, code)`.

### 3.9 `transparency_sections`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `code` | text | Único |
| `name` | text | Obligatorio |
| `description` | text | Opcional |
| `position` | integer | Único; 1 a 10 |
| `is_mandatory` | boolean | Defecto `true` |
| `legal_basis` | text | Opcional |
| `not_applicable` | boolean | Defecto `false` |
| `justification` | text | Obligatorio si `not_applicable` |
| `created_at`, `updated_at` | timestamptz | UTC |

### 3.10 `transparency_items`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `section_id` | uuid | FK `transparency_sections` `restrict` |
| `content_type` | text | Catálogo de tipos indexables |
| `content_id` | uuid | Sin FK; validación en servicio |
| `position` | integer | Defecto `0` |
| `created_at`, `updated_at` | timestamptz | UTC |

Restricción: `UNIQUE (section_id, content_type, content_id)`. Índices `(content_type, content_id)` y `(section_id)`.

### 3.11 `datasets` y `dataset_resources`

`datasets`: `id`, `name`, `slug` (único parcial), `description`, `formats` (`text[]`), `license`, `datos_gov_url`, `publication_date`, `created_at`, `updated_at`, `deleted_at`.
`dataset_resources`: `id`, `dataset_id` (FK `datasets` `cascade`), `name`, `format`, `media_id` (FK `media` `restrict`, opcional), `url` (opcional), `created_at`, `updated_at`, `deleted_at`.
Restricción: `CHECK (media_id IS NOT NULL OR url IS NOT NULL)`.

<a id="t24"></a>
## 4. T2.4 — Esquema PQRSD

### 4.1 `pqrsd_requests`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `radicado` | text | Único |
| `consult_code` | text | Único |
| `type` | text | Catálogo de tipologías |
| `is_anonymous` | boolean | Defecto `false` |
| `requester_name` | text | Opcional; nulo si anónima |
| `requester_document_type` | text | Opcional |
| `requester_document_number` | text | Opcional |
| `requester_email` | text | Opcional |
| `requester_phone` | text | Opcional |
| `requester_address` | text | Opcional |
| `response_channel` | text | Opcional |
| `subject` | text | Obligatorio |
| `body` | text | Obligatorio |
| `status` | text | Catálogo de estados |
| `received_at` | timestamptz | Defecto `now()` |
| `due_at` | timestamptz | Obligatorio |
| `responded_at` | timestamptz | Opcional |
| `closed_at` | timestamptz | Opcional |
| `assigned_to` | uuid | FK `users` `set null`, opcional |
| `created_at`, `updated_at` | timestamptz | UTC |

Índices: `radicado`, `consult_code`, `(status, due_at)`, `assigned_to`, `received_at`. Sin `deleted_at`; se conserva según retención.

### 4.2 `pqrsd_messages`

`id`, `request_id` (FK `pqrsd_requests` `cascade`), `direction` (`CHECK IN ('inbound','outbound')`), `author_user_id` (FK `users` `set null`, opcional), `author_name` (opcional), `body` (obligatorio), `created_at`, `updated_at`.
Índice `(request_id, created_at)`.

### 4.3 `pqrsd_attachments`

`id`, `request_id` (FK `pqrsd_requests` `cascade`), `message_id` (FK `pqrsd_messages` `cascade`, opcional), `media_id` (FK `media` `restrict`), `created_at`, `updated_at`.
Índice `(request_id)`.

### 4.4 `pqrsd_status_history`

`id`, `request_id` (FK `pqrsd_requests` `cascade`), `from_status` (opcional), `to_status` (obligatorio), `changed_by` (FK `users` `set null`, opcional), `reason` (opcional), `created_at`.
Índice `(request_id, created_at)`.

### 4.5 `pqrsd_assignments`

`id`, `request_id` (FK `pqrsd_requests` `cascade`), `assigned_to` (FK `users` `restrict`), `assigned_by` (FK `users` `set null`, opcional), `assigned_at` (defecto `now()`), `due_at` (opcional), `created_at`, `updated_at`.
Índice `(request_id)` y `(assigned_to)`.

### 4.6 `pqrsd_reports`

`id`, `period` (único), `generated_at` (defecto `now()`), `totals` (jsonb), `created_at`, `updated_at`.

### 4.7 Generación de radicado

- Secuencia por año: `PQRSD-{AAAA}-{000001}`.
- Se implementa con una tabla de consecutivos o una secuencia por año; el plan elige una tabla `pqrsd_sequences(year integer primary key, last_value bigint)` con `INSERT ... ON CONFLICT ... DO UPDATE` dentro de la transacción de radicación.
- El código de consulta es un valor aleatorio criptográfico de al menos 12 caracteres, único.
- Si la generación falla, la transacción revierte.

### 4.8 Privacidad y retención

- Los datos personales se consultan solo con permiso de gestión PQRSD.
- La retención se lee de `settings` (clave `pqrsd.retention_years`, defecto 5).
- Al vencer, un job de T3.9 anonimiza los campos del solicitante y conserva el registro y su historial.
- Los logs no registran cuerpo ni datos personales.

<a id="t25"></a>
## 5. T2.5 — Búsqueda e Integridad

### 5.1 Extensiones

- `CREATE EXTENSION IF NOT EXISTS pg_trgm;`
- `CREATE EXTENSION IF NOT EXISTS unaccent;`
- Si falta una extensión, la migración falla con mensaje accionable.
- Se crea `immutable_unaccent(text)` marcada `IMMUTABLE` para índices y columnas generadas.

### 5.2 `url_registry`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `url` | text | Único; ruta normalizada |
| `content_type` | text | Tipo de contenido o `redirect` |
| `content_id` | uuid | Opcional para redirecciones |
| `kind` | text | `CHECK IN ('content','redirect')` |
| `created_at`, `updated_at` | timestamptz | UTC |

Índices: único `url_registry_url_idx`, `(content_type, content_id)`, `(kind)`.

Funciones y triggers:

- `register_url(p_url text, p_content_type text, p_content_id uuid, p_kind text)` hace `INSERT ... ON CONFLICT (url) DO NOTHING` y lanza excepción si la URL pertenece a otro dueño.
- `unregister_url(p_url text)` elimina el registro.
- Triggers `AFTER INSERT OR UPDATE` en `pages`, `news`, `documents`, `galleries`, `events`, `norms`, `contracts`, `projects`, `plans`, `reports`, `datasets` registran la URL calculada.
- Trigger en `redirects` registra `from_path` con `kind='redirect'`.
- El cambio de slug actualiza el registro y crea la redirección 301; la URL anterior permanece reservada.

### 5.3 `search_documents`

| Columna | Tipo | Regla |
| :--- | :--- | :--- |
| `id` | uuid | PK |
| `content_type` | text | Obligatorio |
| `content_id` | uuid | Obligatorio |
| `title` | text | Obligatorio |
| `summary` | text | Opcional |
| `body_text` | text | Obligatorio |
| `url` | text | Obligatorio |
| `section_code` | text | Opcional |
| `published_at` | timestamptz | Opcional |
| `category` | text | Opcional |
| `tags` | text[] | Opcional |
| `search_vector` | tsvector | Generada `STORED` |
| `created_at`, `updated_at` | timestamptz | UTC |

- `search_vector` se genera con `to_tsvector('spanish', coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body_text,''))`.
- Restricción `UNIQUE (content_type, content_id)`.
- Índices: GIN `search_vector`, GIN trigram sobre `immutable_unaccent(lower(title))` y `immutable_unaccent(lower(body_text))`, B-tree `(content_type)`, `(section_code)`, `(published_at)`, `(category)`.

### 5.4 Sincronización

- Función `sync_search_document()` con `CASE TG_TABLE_NAME` que arma el documento por tipo.
- Triggers `AFTER INSERT OR UPDATE` en las tablas indexables.
- Si `deleted_at` no es nulo o la fila se elimina, se borra el documento de búsqueda.
- Tipos indexables: `page`, `news`, `document`, `norm`, `contract`, `project`, `dataset`, `event`, `faq`.
- El texto se obtiene de `body_text`, `description`, `summary` o equivalentes; el resumen se limita a 300 caracteres para el listado.

### 5.5 Integridad adicional

- Índices por tipo, sección, fecha y categoría en `search_documents`.
- Índices parciales por slug en cada tabla.
- Checksums indexados en `media` y `document_versions`.
- El trigger `set_updated_at` se replica en cada tabla nueva con `updated_at`.
- Se mantiene la inmutabilidad de `audit_log`.

<a id="t26"></a>
## 6. T2.6 — Catálogos y Seeds

### 6.1 Catálogos

`apps/api/src/db/seed/catalogs/transparency-sections.ts` define las 10 secciones:

| Orden | Código | Nombre |
| :--- | :--- | :--- |
| 1 | `info-entidad` | Información de la entidad |
| 2 | `normatividad` | Normatividad |
| 3 | `contratacion` | Contratación |
| 4 | `planeacion` | Planeación, Presupuesto e Informes |
| 5 | `tramites` | Trámites |
| 6 | `participa` | Participa |
| 7 | `datos-abiertos` | Datos abiertos |
| 8 | `grupos-interes` | Información específica para grupos de interés |
| 9 | `obligacion-reporte` | Obligación de reporte de información específica |
| 10 | `tributaria` | Información tributaria en entidades territoriales locales |

La sección 10 se siembra con `not_applicable=true` y justificación jurídica.

`apps/api/src/db/seed/catalogs/settings.ts` define claves iniciales: contacto, canales, redes, footer, políticas, retención PQRSD y metadatos del sitio. Los valores pendientes de la entidad se siembran vacíos o con marcadores explícitos.

### 6.2 Fixtures de desarrollo

- `fixtures/content.ts`: páginas, noticias, categorías, etiquetas, medios, documentos, versiones, galerías, menús, redirecciones, eventos y FAQ.
- `fixtures/mission.ts`: normas, contratos, proyectos, planes, informes, presupuestos, secciones/ítems de Transparencia y datasets.
- `fixtures/pqrsd.ts`: solicitudes, mensajes, adjuntos, historial y asignaciones.
- No se siembran binarios reales; `media` usa claves de ejemplo y textos alternativos.

### 6.3 Idempotencia y seguridad

- UPSERT por clave natural (`slug`, `key`, `code`, `number`, `period`).
- Cada seed corre dentro de una transacción.
- `--test` usa `cpgmae_test`.
- Los fixtures se ejecutan solo con `--fixtures` y `NODE_ENV !== 'production'`.
- En producción, `--fixtures` falla con código distinto de cero.
- `scripts/db/seed.ts` orquesta RBAC + catálogos + fixtures opcionales.

## 7. Migraciones y Comandos

### 7.1 Migraciones

1. **0003_content_schema**: `media`, `documents`, `document_versions`, `pages`, `news`, categorías, etiquetas, enlaces, galerías, menús, redirecciones, settings, events y faqs; índices y checks.
2. **0004_mission_schema**: normas, comentarios, contratos, documentos contractuales, proyectos, planes, informes, presupuestos, rubros, transparencia y datasets.
3. **0005_pqrsd_schema**: solicitudes, mensajes, adjuntos, historial, asignaciones, reportes y secuencia.
4. **0006_search_integrity**: extensiones, `url_registry`, `search_documents`, funciones, triggers y índices de búsqueda.
5. Migraciones `--custom` para triggers y funciones que Drizzle Kit no genera.
6. Si la revisión de T2.1 detecta una carencia, se crea una migración correctiva antes de `0003`.

### 7.2 Comandos

Se reutilizan los comandos existentes:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "tsx scripts/db/migrate.ts",
    "db:seed": "tsx scripts/db/seed.ts",
    "db:setup": "pnpm db:migrate && pnpm db:seed",
    "db:setup:test": "tsx scripts/db/migrate.ts --test && tsx scripts/db/seed.ts --test",
    "db:seed:fixtures": "tsx scripts/db/seed.ts --fixtures",
    "db:studio": "drizzle-kit studio",
    "test:integration": "vitest run --config vitest.integration.config.ts"
  }
}
```

### 7.3 Reglas de migración

- No se editan migraciones ya aplicadas.
- La API no migra ni siembra al arrancar.
- Cada migración falla con código distinto de cero y mensaje accionable.
- Las migraciones nuevas se generan después de actualizar `schema/index.ts`.

## 8. Enums y Contratos Compartidos

- `packages/contracts` agrega constantes de:
  - `contentType` (`page`, `news`, `document`, `norm`, `contract`, `project`, `dataset`, `event`, `faq`).
  - `mediaKind` (`image`, `document`, `video`, `audio`, `other`).
  - `linkType`, `menuLocation`, `eventAllDay`, `normType`, `validityStatus`, `contractType`, `budgetCategory`, `pqrsdType`, `pqrsdStatus`.
- La base usa `text` + `CHECK`; los contratos usan Zod con los mismos valores.
- No se comparten tipos de Drizzle con el frontend.

## 9. Estrategia de Pruebas

### 9.1 Unitarias

- Constantes de catálogos y listas permitidas.
- Funciones puras de cálculo de rutas canónicas y normalización de slugs.
- Validaciones de saneado y extracción de texto plano (cuando existan en servicios).
- No requieren PostgreSQL.

### 9.2 Integración

- Existencia de todas las tablas, columnas, claves, índices y checks.
- `set_updated_at` en cada tabla nueva.
- UUID v7 en claves primarias.
- Borrado lógico: el contenido con `deleted_at` no aparece en consultas de listado.
- Unicidad parcial de slugs y reutilización bloqueada tras borrado lógico.
- `media` exige checksum y valida tamaño.
- `document_versions` conserva versiones y la vigente es la mayor.
- N:N de noticias con categorías y etiquetas.
- `url_registry` rechaza duplicados entre tipos y redirecciones.
- `redirects` reserva `from_path`.
- `transparency_items` rechaza duplicados y soporta polimorfismo.
- `budget_items` rechaza códigos repetidos por presupuesto.
- PQRSD: radicado único, código de consulta único, historial por cambio de estado, anonimato.
- `search_documents`: trigger de alta, cambio y borrado lógico; índices GIN y trgm.
- Seeds: idempotencia, 10 secciones, fallo de fixtures en producción.
- Transacciones revertidas en cada prueba.

### 9.3 Configuración

- `apps/api/vitest.integration.config.ts` sigue incluyendo `src/**/*.integration.test.ts`.
- Las pruebas de integración no entran en `pnpm test`.
- La cobertura global se mantiene ≥ 80 %.

## 10. Matriz de Cobertura EARS

| Requisitos | Componente / Artefacto | Estrategia |
| :--- | :--- | :--- |
| RF-F2-01 a RF-F2-21 | Convenciones y migraciones | Constraints, triggers, configuración de seed y pruebas de integración. |
| RF-F2-22 a RF-F2-51 | `schema/content/*`, `url_registry`, triggers | Tablas de contenido, checks, índices parciales y pruebas de borrado lógico/URLs. |
| RF-F2-52 a RF-F2-63 | `schema/mission/*` | Tablas misionales, checks de presupuesto y pruebas de polimorfismo. |
| RF-F2-64 a RF-F2-77 | `schema/pqrsd/*`, secuencia | Tablas PQRSD, generación de radicado y pruebas de privacidad. |
| RF-F2-78 a RF-F2-88 | `schema/search/*`, funciones y triggers | `search_documents`, `url_registry`, extensiones y pruebas de sincronización. |
| RF-F2-89 a RF-F2-94 | `seed/catalogs/*`, `seed/fixtures/*` | Seeds idempotentes y pruebas de segunda ejecución. |
| RF-F2-95 a RF-F2-101 | Índices y catálogos compartidos | Índices de filtro, validaciones de menú, datasets y registro de tipos indexables. |

## 11. Lista de Tareas de Código (Checklist Atómico)

### Fase A — Revisión de T2.1

- [ ] Auditar `schema/*`, migraciones y readiness contra las decisiones del maestro.
- [ ] Registrar hallazgos y confirmar que no hay cambios estructurales o crear migración correctiva.
- [ ] Actualizar la nota de T2.1 en `TASKS.md` para apuntar al maestro.
- [ ] Ejecutar `pnpm --filter @cpgmae/api typecheck` y `test`.

### Fase B — T2.2 Contenido

- [ ] Crear `schema/content/media.ts`.
- [ ] Crear `schema/content/documents.ts` y `document_versions`.
- [ ] Crear `schema/content/pages.ts`, `news.ts`, categorías, etiquetas y enlaces.
- [ ] Crear `schema/content/galleries.ts`, `menus.ts`, `redirects.ts`, `settings.ts`.
- [ ] Crear `schema/content/events.ts` y `faqs.ts`.
- [ ] Exportar en `schema/index.ts` y declarar relaciones.
- [ ] Generar `0003_content_schema`.
- [ ] Aplicar trigger `set_updated_at` a las tablas nuevas.
- [ ] Escribir pruebas de integración de constraints y borrado lógico.

### Fase C — T2.3 Misional

- [ ] Crear `schema/mission/norms.ts`, `contracts.ts`, `projects.ts`, `plans.ts`, `reports.ts`.
- [ ] Crear `schema/mission/budgets.ts` con `budget_items`.
- [ ] Crear `schema/mission/transparency.ts` con secciones e ítems.
- [ ] Crear `schema/mission/datasets.ts` con recursos.
- [ ] Exportar, relacionar y generar `0004_mission_schema`.
- [ ] Escribir pruebas de constraints y polimorfismo.

### Fase D — T2.4 PQRSD

- [ ] Crear `schema/pqrsd/requests.ts`, `messages.ts`, `attachments.ts`, `workflow.ts`, `reports.ts`.
- [ ] Crear la secuencia anual de radicado.
- [ ] Generar `0005_pqrsd_schema`.
- [ ] Escribir pruebas de radicado, anonimato e historial.

### Fase E — T2.5 Búsqueda e integridad

- [ ] Verificar `pg_trgm` y `unaccent`; crear `immutable_unaccent`.
- [ ] Crear `schema/search/url-registry.ts` y `schema/search/search-documents.ts`.
- [ ] Crear funciones y triggers de `url_registry`.
- [ ] Crear función y triggers de `search_documents`.
- [ ] Generar `0006_search_integrity` y migraciones `--custom`.
- [ ] Crear índices GIN, trgm y B-tree.
- [ ] Escribir pruebas de unicidad, sincronización y borrado lógico.

### Fase F — T2.6 Catálogos y seeds

- [ ] Crear `seed/catalogs/transparency-sections.ts`.
- [ ] Crear `seed/catalogs/settings.ts`.
- [ ] Crear `seed/fixtures/content.ts`, `mission.ts`, `pqrsd.ts`.
- [ ] Crear `seed/seed-catalogs.ts` y `seed/seed-fixtures.ts`.
- [ ] Extender `scripts/db/seed.ts` con `--fixtures` y guarda de producción.
- [ ] Escribir pruebas de idempotencia y guarda de entorno.

### Fase G — Verificación

- [ ] `pnpm --filter @cpgmae/api db:generate`.
- [ ] `pnpm --filter @cpgmae/api db:migrate`.
- [ ] `pnpm --filter @cpgmae/api db:seed`.
- [ ] `pnpm --filter @cpgmae/api db:seed` dos veces sin duplicados.
- [ ] `pnpm --filter @cpgmae/api test:integration`.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- [ ] Verificar cobertura ≥ 80 %.
- [ ] Actualizar `README.md` y `docs/`.
- [ ] No crear commit ni push.

## 12. Verificación Manual

1. `pnpm db:up` deja PostgreSQL 18 disponible.
2. `pnpm --filter @cpgmae/api db:migrate` aplica `0003` a `0006` y termina con código cero.
3. `pnpm --filter @cpgmae/api db:studio` muestra todas las tablas y relaciones.
4. `pnpm --filter @cpgmae/api db:seed` crea admin, `system:all`, 10 secciones y settings.
5. Insertar una página y verificar su fila en `url_registry`.
6. Insertar una noticia con dos categorías y una etiqueta.
7. Insertar un documento con dos versiones y verificar la vigente.
8. Marcar una fila con `deleted_at` y comprobar que desaparece de `search_documents`.
9. Insertar una URL duplicada y comprobar el error de conflicto.
10. Ejecutar `db:seed` dos veces y comparar conteos.
11. Ejecutar `db:seed:fixtures` en desarrollo y luego simular producción para comprobar el rechazo.

## 13. Riesgos y Mitigaciones

| Riesgo | Mitigación |
| :--- | :--- |
| Triggers de búsqueda complejos y frágiles | Función central con `CASE`, pruebas por tipo y fallback a sincronización en servicio si un tipo no se puede mapear. |
| Polimorfismo sin integridad referencial en `transparency_items` | Validación en servicio, índice compuesto y pruebas de contenido inexistente. |
| Colisiones de slug tras borrado lógico | Índices únicos parciales `WHERE deleted_at IS NULL` y prueba de reutilización bloqueada. |
| `unaccent` no es inmutable para índices | Wrapper `immutable_unaccent` y pruebas de creación de índice. |
| Evolución de catálogos con `CHECK` | Constantes compartidas y migraciones aditivas; evitar `pgEnum` rígido. |
| Volumen de migraciones y orden | Migraciones por tarea, revisión del journal y ejecución en `cpgmae_test` primero. |
| Fixtures contaminando producción | Bandera `--fixtures`, `NODE_ENV !== 'production'` y prueba negativa. |
| Retención PQRSD sin valor confirmado | Clave en `settings`, defecto 5 años y decisión registrada como duda abierta. |
| Duplicación de reglas entre DB y contratos | Fuente única de valores en `packages/contracts` y checks en la base. |

## 14. Handoff a Fase 3

- **T3.3:** usa `media`, `documents` y `document_versions` para carga, checksum, miniaturas y descarga.
- **T3.4:** usa `pages`, `news`, categorías y etiquetas para CRUD y publicación directa.
- **T3.5:** usa `menus`, `settings`, `redirects`, `events`, `faqs` y `galleries`.
- **T3.6:** usa `norms`, `norm_comments`, `contracts`, `contract_documents` y `transparency_*`.
- **T3.7:** usa `plans`, `reports`, `budgets`, `budget_items`, `projects`, `datasets` y `dataset_resources`.
- **T3.8:** consulta `search_documents` y aplica filtros/facetas.
- **T3.9:** implementa retención, anonimización y purga con `settings`.
- **T3.10 y T3.11:** usan `pqrsd_*` y la secuencia de radicado.

## 15. Dudas Abiertas

- Retención PQRSD por defecto (se propone 5 años).
- Semántica final de `norm_comments`.
- Inclusión de eventos, FAQ y datasets en la búsqueda global.
- Purga física de filas con `deleted_at` y plazo.
- Reutilización de claves de `settings` tras borrado lógico.
- Confirmación de que no se requieren roles adicionales a `admin`.
