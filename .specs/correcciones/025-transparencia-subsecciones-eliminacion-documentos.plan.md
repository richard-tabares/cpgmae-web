# Plan de Implementación: 025 — Subsecciones de Transparencia y eliminación del módulo Documentos

**Espec de referencia:** `.specs/correcciones/025-transparencia-subsecciones-eliminacion-documentos.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** PostgreSQL + Drizzle ORM, Express 5, Zod, Next.js App Router, React, Tailwind CSS, Vitest y Playwright.
- **Base de datos:**
  - `apps/api/src/db/schema/mission/transparency.ts`.
  - `apps/api/src/db/schema/content/media.ts`.
  - Nueva migración `apps/api/src/db/migrations/0017_transparency_subsections_media_documents.sql` y actualización de `meta/_journal.json`.
- **Contratos:**
  - `packages/contracts/src/mission/transparency.ts`.
  - `packages/contracts/src/media/index.ts`.
  - `packages/contracts/src/content/documents.ts` (eliminación y retiro de exports).
  - `packages/contracts/src/search/index.ts`.
- **Backend:**
  - `apps/api/src/modules/transparency/{transparency.repository,transparency.service,transparency.controller,transparency.routes}.ts`.
  - `apps/api/src/modules/media/{media.repository,media.service,media.controller}.ts`.
  - Eliminación de `apps/api/src/modules/documents/*`.
  - `apps/api/src/http/api-router.ts`, `apps/api/src/container.ts`.
  - `apps/api/src/modules/search/search.repository.ts`.
  - `apps/api/src/core/content/purge.ts`.
  - `apps/api/src/modules/openapi/registry.ts` y snapshot.
- **Frontend:**
  - `apps/web/src/features/admin/transparency/transparency-manager.tsx`.
  - `apps/web/src/app/(admin)/gestion/(panel)/transparencia/page.tsx`.
  - `apps/web/src/features/admin/media/*`.
  - `apps/web/src/app/(admin)/gestion/(panel)/contenido/medios/page.tsx`.
  - `apps/web/src/features/transparency/transparency-accordion.tsx`.
  - `apps/web/src/app/(public)/transparencia/{page.tsx,[code]/page.tsx}`.
  - Eliminación de `apps/web/src/app/(public)/documentos/*`, `apps/web/src/app/(public)/galeria/publicaciones/*` y `apps/web/src/features/admin/documents/*`.
  - Eliminación de páginas admin `apps/web/src/app/(admin)/gestion/(panel)/contenido/documentos/*`.

## 2. Contratos de Datos y Esquemas

### Transparencia

```typescript
export const TRANSPARENCY_CONTENT_TYPES = [
  'page',
  'media',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
  'link',
] as const

export const transparencySubsectionSchema = z.object({
  id: uuidSchema,
  sectionId: uuidSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  position: z.number().int().min(0),
  itemCount: z.number().int().min(0),
  recentItems: z.array(transparencyItemSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencyItemSchema = z.object({
  id: uuidSchema,
  subsectionId: uuidSchema,
  contentType: transparencyContentTypeSchema,
  contentId: uuidSchema.nullable(),
  position: z.number().int().min(0),
  contentTitle: z.string(),
  contentSummary: z.string().nullable(),
  contentUrl: z.string(),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  isExternal: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencySectionSchema = transparencySectionSchemaBase.extend({
  subsections: z.array(transparencySubsectionSchema),
})
```

- `transparencyLandingSubsectionSchema` extiende la subsección con `items: z.array(transparencyItemSchema)`.
- `transparencyLandingSectionSchema` extiende la sección con `subsections: z.array(transparencyLandingSubsectionSchema)`.
- `transparencySectionDetailSchema` mantiene `items` planos agregados de todas las subsecciones para `/transparencia/[code]`.
- Esquemas nuevos:
  - `createTransparencySubsectionSchema`: `sectionId` (o inferido por ruta), `name`, `description?`, `position?`.
  - `updateTransparencySubsectionSchema`: `name?`, `description?`.
  - `reorderTransparencySubsectionsSchema`: `items: Array<{ id: uuid, position: int >= 0 }>`.
- `createTransparencyItemSchema`:
  - `subsectionId` obligatorio.
  - Para `link`: `contentId` omitido, `title` y `url` obligatorios, `summary` opcional.
  - Para otros tipos: `contentId` obligatorio.
  - Validación de URL con función compartida: acepta `http://`, `https://` o ruta relativa iniciando `/`; rechaza otros esquemas.
- `transparencyItemListQuerySchema` cambia `sectionId` por `subsectionId` opcional.
- `transparencyActiveContentSchema` añade `status` de medios (`public`/`private`, `deleted`) o campo equivalente para el selector de medios.

### Medios

- `mediaSchema` y respuestas añaden:
  - `title: string | null`
  - `description: string | null`
  - `documentType: string | null`
  - `publicationDate: string | null` (fecha ISO `YYYY-MM-DD`)
  - `source: string | null`
  - `author: string | null`
  - `accessibilityChecked: boolean`
  - `accessibilityNotes: string | null`
- `mediaUploadFieldsSchema` y `updateMediaSchema` aceptan estos campos.
- Validación en servicio:
  - Si `kind = 'document'`: `title`, `description`, `documentType`, `publicationDate` obligatorios; `accessibilityChecked` obligatorio para publicar.
  - Si `kind = 'image'`: campos de documento no aplican; se conservan `altText`, `caption`, `credit`.
- `mediaUploadResponseSchema` y formularios admin muestran errores por campo.

### Búsqueda y permisos

- Quitar `document` de `SEARCH_CONTENT_TYPES`.
- Eliminar contratos de Documentos y sus exports.
- Quitar permisos `documents:read` y `documents:write` de `BASE_PERMISSIONS` y de etiquetas de roles.

## 3. Base de Datos y Migración

Migración `0017`:

1. `DELETE FROM transparency_items`.
2. Crear `transparency_subsections`:
   - `id uuid primary key default uuidv7()`.
   - `section_id uuid not null` FK `transparency_sections(id) on delete restrict`.
   - `name text not null`, `description text`, `position integer not null default 0`.
   - `created_at`, `updated_at` con trigger `set_updated_at()`.
   - Check `position >= 0`; índices por `section_id` y `(section_id, position)`.
3. Reestructurar `transparency_items`:
   - Eliminar FK, índices y columna `section_id`.
   - Agregar `subsection_id uuid not null` FK `transparency_subsections(id) on delete cascade`.
   - Hacer `content_id` nullable.
   - Agregar `link_title text`, `link_url text`, `link_summary text`.
   - Índice único `(subsection_id, content_type, content_id)`.
   - Índices por `subsection_id` y `(content_type, content_id)`.
   - Check de coherencia: `link` requiere `link_title` y `link_url` no nulos; otros tipos requieren `content_id` no nulo.
4. Ampliar `media`:
   - Agregar columnas `title`, `description`, `document_type`, `publication_date`, `source`, `author`, `accessibility_checked` (default `false`), `accessibility_notes`.
   - Índice por `document_type` y `publication_date`.
5. Eliminar módulo Documentos:
   - Borrar `search_documents` con `content_type = 'document'`.
   - `DROP TABLE document_versions`, `DROP TABLE documents` (los triggers asociados se eliminan con las tablas).
   - Eliminar permisos `documents:read` y `documents:write` de `permissions` (cascada en `role_permissions`).

Esquema Drizzle:
- Actualizar `transparencySections`, añadir `transparencySubsections`, actualizar `transparencyItems`.
- Actualizar `media`.
- Eliminar `documents.ts` y exportarlo fuera de `schema/content/index.ts`.
- Revisar `schema.integration.test.ts` y pruebas de DB para nuevas tablas/columnas.

## 4. API — Transparencia

### Repositorio (`transparency.repository.ts`)

- `listSections`, `findSectionByCode`, `findSectionById`, `updateSection` se mantienen.
- Nuevos:
  - `listSubsections(sectionIds?)` ordenado por sección y posición.
  - `findSubsectionById`, `findSubsectionsByIds`.
  - `createSubsection`, `updateSubsection`, `deleteSubsection`, `maxSubsectionPosition`, `reorderSubsections`.
- Ítems:
  - `listItems(subsectionIds?)`.
  - `findItem(subsectionId, contentType, contentId)` (solo para ítems con `contentId`).
  - `maxPosition(subsectionId)`.
  - `createItem` acepta `subsectionId`, `contentId` nullable y campos de enlace.
- Contenido:
  - `listActiveContents` continúa para tipos de `search_documents`.
  - Nuevo `listActiveMedia({ q?, limit? })` que lista medios no eliminados con `kind`, `visibility`, `originalName`, `title`, metadatos de documento y `createdAt`.
  - `findMediaByIds(ids)` para resolver ítems `media`.
  - `findContents` se mantiene para tipos de `search_documents`.

### Servicio (`transparency.service.ts`)

- `toItem` soporta:
  - Contenido de `search_documents`.
  - Medio: título desde `title` o `caption`/`altText`/`originalName`; resumen desde `description`/`caption`/`altText`; URL `/api/v1/media/{id}`; fecha `publicationDate` o `createdAt`; `isExternal: false`.
  - Enlace: título/resumen/URL desde columnas `link_*`; `isExternal` si inicia con `http://` o `https://`.
- `isVisible`:
  - Contenido de `search_documents`: regla actual (fecha futura, documento eliminado/medio privado para `document` ya no aplica; retirar rama de documentos).
  - Medio: `deletedAt === null && visibility === 'public'`.
  - Enlace: siempre visible.
- Construcción jerárquica:
  - `buildSections()` devuelve secciones con subsecciones; cada subsección con ítems visibles ordenados por fecha descendente y luego posición.
  - `itemCount` de subsección = total de ítems visibles; `recentItems` = primeros 3.
  - `itemCount` de sección = suma de ítems visibles de sus subsecciones.
  - `landing()` devuelve secciones con subsecciones y `items` completos.
  - `listSections()` devuelve secciones con subsecciones resumidas sin `items` completos (conservando `recentItems`).
  - `buildDetail(code)` devuelve sección con subsecciones resumidas y `items` planos agregados y ordenados para `/transparencia/[code]`.
- Subsecciones:
  - `createSubsection(sectionId, input, actor)`: valida sección existente, asigna posición final si no se envía, audita `transparency_subsection.created`.
  - `updateSubsection(id, input, actor)`: valida existencia y audita `transparency_subsection.updated`.
  - `deleteSubsection(id, actor)`: valida existencia, elimina (cascada de ítems) y audita `transparency_subsection.deleted`.
  - `reorderSubsections(input, actor)`: valida ids existentes y que pertenezcan a la misma sección, persiste posiciones y audita `transparency_subsection.reordered`.
- Ítems:
  - `createItem(input, actor)`:
    - Valida subsección existente.
    - Si `link`: valida URL permitida y guarda `link_*`.
    - Si `media`: valida medio existente y no eliminado.
    - Otros tipos: reutiliza `requireContent`.
    - Valida duplicados por subsección/contenido.
    - Asigna posición final y audita `transparency_item.created`.
  - `reorderItems` y `deleteItem` se mantienen adaptados a subsecciones.
- `searchContents`:
  - Para `contentType = 'media'`: devuelve medios no eliminados con id, tipo de archivo, título, visibilidad, fecha y URL.
  - Para otros tipos: comportamiento actual.
- `deleteSection` sigue rechazando eliminación.

### Rutas y controlador

- `GET /admin/transparency/sections`: listado administrativo con subsecciones resumidas.
- `PATCH /admin/transparency/sections/:id`: sin cambios de contrato salvo subsecciones en respuesta.
- `POST /admin/transparency/sections/:sectionId/subsections`: crear subsección.
- `PATCH /admin/transparency/subsections/:id`: editar subsección.
- `DELETE /admin/transparency/subsections/:id`: eliminar subsección.
- `PUT /admin/transparency/subsections/order`: reordenar subsecciones.
- `GET /admin/transparency/items?subsectionId=`: listar ítems.
- `POST /admin/transparency/items`: crear ítem con `subsectionId`, `contentType`, `contentId`/`link`.
- `PUT /admin/transparency/items/order` y `DELETE /admin/transparency/items/:id`: se mantienen.
- Público:
  - `GET /transparency`: landing con secciones → subsecciones → ítems.
  - `GET /transparency/:code`: detalle con subsecciones resumidas e `items` planos.
- Actualizar validaciones de respuesta en controlador y `openapi/registry.ts`.

## 5. API — Medios y eliminación de Documentos

### Medios

- `media.repository.ts`:
  - Incluir nuevas columnas en `list`, `findById`, `create`, `update`, `restore`.
  - Búsqueda `q` puede considerar `originalName` y `title` para documentos.
- `media.service.ts`:
  - `upload`: valida campos de documento según `kind`; persiste metadatos.
  - `update`: valida y actualiza campos de documento para `kind = 'document'`; mantiene reglas de imagen y visibilidad.
  - `getPublicMeta`: incluir `title` y `description` si se requieren para vistas públicas.
- `media.controller.ts`/routes: `parseInput` con esquemas extendidos; sin endpoints nuevos si se reutiliza `/admin/media`.
- `openapi/registry.ts`: actualizar esquemas de Medios.

### Eliminación de Documentos

- Eliminar carpeta `apps/api/src/modules/documents` completa (servicio, repositorio, controlador, rutas y pruebas asociadas).
- Retirar imports y registros en `container.ts` y `http/api-router.ts` para rutas públicas y admin.
- Eliminar endpoints de Documentos y tag `Documentos` en `openapi/registry.ts`.
- `search.repository.ts`: eliminar `publicDocumentCondition`, imports de `schema.documents` y referencias al tipo `document`.
- `core/content/purge.ts`: retirar referencias a documentos si dependen de la tabla eliminada; mantener limpieza de `transparency_items` actualizada a `subsectionId` si aplica.
- `search_documents` mantiene su tabla; solo se eliminan filas de tipo `document` en migración.
- Actualizar `vitest.config.ts` retirando exclusiones de cobertura de documentos.
- Revisar referencias residuales en seeds, fixtures, pruebas de integración y `schema.integration.test.ts`.

## 6. Frontend — Panel Administrativo

### Transparencia

Archivo principal: `apps/web/src/features/admin/transparency/transparency-manager.tsx`.

- Estado y datos:
  - Recibe secciones con subsecciones resumidas e ítems agrupados por subsección (o lista plana con `subsectionId`).
  - `ordered = sections.sort(position)`.
  - `subsectionsFor(sectionId)` ordenadas por posición; `itemsFor(subsectionId)` ordenados por posición.
- Tarjeta de sección:
  - Badges: `Sección N`, `No aplica`, cantidad de subsecciones/ítems, `Obligatoria`.
  - Acciones: `Editar sección` y `Agregar subsección` (reemplaza `Agregar ítem`).
  - Bloque de justificación si `notApplicable`.
  - Estado vacío “Sección sin subsecciones” con acción para agregar la primera.
- Tarjeta/lista de subsección:
  - Nombre, descripción y badges de cantidad de ítems.
  - Acciones con `IconActionButton`: editar subsección, agregar ítem, subir, bajar, eliminar subsección.
  - Tabla de ítems con contenido, tipo y orden; acciones subir, bajar, retirar.
  - Estado vacío “Subsección sin ítems” con botón para agregar ítem.
- Diálogos:
  - Crear/editar subsección: `TextField` nombre, `Textarea` descripción; validación con `createTransparencySubsectionSchema`/`updateTransparencySubsectionSchema`.
  - Eliminar subsección: `ConfirmDialog` con advertencia de desasociación de ítems.
  - Crear ítem:
    - Select de subsección (preseleccionada desde el botón de la subsección; editable).
    - Select de tipo con etiquetas: `Medio`, `Enlace (URL)`, `Página`, `Norma`, `Contrato`, `Plan`, `Informe`, `Proyecto`, `Dataset`.
    - Para `media`: búsqueda contra `/admin/transparency/content?contentType=media`, radio con título, tipo y visibilidad.
    - Para `link`: campos `Título`, `URL`, `Descripción`; ayuda indicando que acepta `https://...` o `/ruta-interna`.
    - Para otros tipos: búsqueda actual de contenido activo.
- Manejo de API:
  - Subsecciones: POST `/admin/transparency/sections/:id/subsections`, PATCH/DELETE `/admin/transparency/subsections/:id`, PUT `/admin/transparency/subsections/order`.
  - Ítems: POST `/admin/transparency/items` con `subsectionId`; reorder y delete actuales.
  - `router.refresh()` tras mutaciones y toasts existentes.

Página `apps/web/src/app/(admin)/gestion/(panel)/transparencia/page.tsx`:
- Actualizar descripción y contratos de lectura.
- Cargar secciones y todos los ítems (`transparencyItemsResponseSchema` actualizado).
- Mantener control de permisos `transparency:read/write`.

### Medios

- `media-upload-form.tsx`:
  - Detectar si el archivo seleccionado es imagen o documento.
  - Para imagen: campos actuales y validación de `altText`.
  - Para documento: mostrar y enviar `title`, `description`, `documentType`, `publicationDate`, `source`, `author`, `accessibilityChecked`, `accessibilityNotes`.
  - Enviar campos en `FormData` al endpoint `/admin/media`.
  - Si se marca visibilidad pública y es documento, exigir `accessibilityChecked`.
- `media-row-actions.tsx`:
  - Diálogo de edición incluye campos de documento si `media.kind === 'document'`.
  - Validación con `updateMediaSchema`.
- Página `contenido/medios/page.tsx`:
  - Columna/resumen de documento: tipo de documento y fecha si aplica.
  - Ajustar textos de “Biblioteca de imágenes y documentos”.
  - Mantener filtros por tipo y visibilidad.

### Eliminación de la sección Documentos en admin

- Eliminar `apps/web/src/app/(admin)/gestion/(panel)/contenido/documentos/*` y `apps/web/src/features/admin/documents/*`.
- Quitar enlace de `apps/web/src/components/layout/admin-nav.ts`.
- Quitar tarjeta de Documentos y su lectura en `apps/web/src/app/(admin)/gestion/(panel)/page.tsx`.
- Quitar fila y lectura `getDocuments` en `apps/web/src/app/(admin)/gestion/(panel)/reportes/page.tsx`.
- Quitar enlace y permiso `documents:read` en `apps/web/src/app/(admin)/gestion/(panel)/contenido/participa/page.tsx`.
- Quitar etiqueta `documents` en `apps/web/src/features/admin/roles/role-permissions-form.tsx`.
- Revisar textos y tipos de `apps/web/src/features/search/search-panel.tsx` y otros componentes que mencionen documentos.

## 7. Frontend — Portal Público y Cliente API

### Transparencia

- `apps/web/src/features/transparency/transparency-accordion.tsx`:
  - Mantener `openId` exclusivo y ARIA actual.
  - Panel expandido:
    - Descripción de sección.
    - Si `notApplicable`: bloque “No aplica” + justificación.
    - Si no hay subsecciones: mensaje “Esta sección aún no tiene subsecciones publicadas.”
    - Si hay subsecciones: listarlas en orden, cada una con encabezado `h3`, descripción opcional y:
      - Si no hay ítems visibles: mensaje de subsección sin ítems publicados.
      - Si hay ítems: lista con tipo, fecha, título/enlace y resumen.
    - Enlace “Ver sección” a `/transparencia/${section.code}`.
  - Render de enlaces:
    - `item.isExternal`: `<a href={item.contentUrl} target="_blank" rel="noopener noreferrer">`.
    - Interno: `<Link href={item.contentUrl}>`.
  - Mostrar etiqueta legible del tipo de ítem (`media` → “Medio”, `link` → “Enlace”, etc.).
- `apps/web/src/app/(public)/transparencia/page.tsx`:
  - Consumir `getTransparency()` con nuevo contrato.
  - Mantener `EmptyState` de error.
- `apps/web/src/app/(public)/transparencia/[code]/page.tsx`:
  - Mantener listado plano usando `section.items` agregados del detalle.
  - Ajustar etiqueta de tipo si se muestra `media` o `link`; actualmente muestra `item.contentType`.
- `apps/web/src/lib/api/content.ts`:
  - `getTransparency()` y `getTransparencySection()` con esquemas actualizados.
  - Eliminar `getDocuments`, `getDocument`, `getDocumentVersions` y sus imports.

### Eliminación de Documentos en portal público

- Eliminar `apps/web/src/app/(public)/documentos/[slug]/page.tsx`.
- Eliminar `apps/web/src/app/(public)/galeria/publicaciones/page.tsx` y enlace desde `apps/web/src/app/(public)/galeria/page.tsx`.
- Quitar `/galeria/publicaciones` de `apps/web/src/app/sitemap.ts`.
- Actualizar descripción de `/buscar` retirando “documentos”.
- Eliminar/ajustar componentes y tipos exclusivos de Documentos si quedan sin uso.
- Mantener `DocumentAttachments` y `ContentDocument` de páginas/noticias porque usan medios (`mediaId`) y no la tabla `documents`.

## 8. Seeds, Fixtures y Pruebas

### Seeds y fixtures

- Eliminar fixtures `DOCUMENT_FIXTURES`, `DOCUMENT_VERSION_FIXTURES` y referencias en `seed-fixtures.ts` e `ids.ts`.
- Actualizar `TRANSPARENCY_ITEM_FIXTURES` a subsecciones:
  - Agregar fixtures de subsecciones por sección.
  - Ítems con `subsectionId` en lugar de `sectionCode`.
  - Mantener ejemplos de página, norma, contrato y añadir medio/enlace si aplica.
- Actualizar `seed-fixtures.ts` para insertar subsecciones antes de ítems y usar `subsectionId`.
- Retirar permisos `documents:*` de `rbac-catalog.ts` y limpiar pruebas/roles que los referencien.
- Revisar `seed-catalogs.ts`: no crear subsecciones por defecto; solo catálogo de secciones legales.

### Pruebas

- Contratos:
  - `packages/contracts/src/mission` pruebas de transparencia: subsecciones, ítems media/link, validación de URL.
  - `packages/contracts/src/media` pruebas de campos de documento.
  - `packages/contracts/src/search/search.test.ts`: quitar `document`.
  - Eliminar pruebas de `content/documents`.
- API:
  - `transparency.service.test.ts`: CRUD/reorden subsecciones, landing jerárquico, detalle plano, ítems media/link, duplicados, validaciones, visibilidad.
  - `t36.integration.test.ts` y pruebas de integración de esquema/DB: nuevas tablas, columnas, cascada y eliminación de tablas de documentos.
  - `media.service.test.ts`: altas y edición de documentos con metadatos, validaciones y publicación.
  - `search` pruebas: sin tipo `document`.
  - Eliminar `documents.*.test.ts`.
- Web:
  - `transparency-manager.test.tsx`: crear/editar/eliminar/reordenar subsección, agregar ítem desde subsección, tipo medio y tipo enlace, validaciones de URL.
  - `transparency-accordion.test.tsx`: render de subsecciones, ítems, enlaces internos/externos, vacíos y no aplica.
  - `media-upload-form.test.tsx` y `media-row-actions.test.tsx`: campos de documento y validaciones.
  - Pruebas de dashboard/reportes/participa/roles afectadas por retiro de Documentos.
  - Eliminar `document-form.test.tsx`, `document-version-form.test.tsx` y pruebas de páginas de documentos.
- E2E / accesibilidad:
  - `e2e/public.spec.ts`: acordeón exclusivo con subsecciones e ítems; enlace interno/externo.
  - `e2e/a11y.spec.ts`: `/transparencia` sin violaciones.
  - Actualizar rutas/flujos e2e que usen `/documentos`, `/galeria/publicaciones` o `/gestion/contenido/documentos`.

## 9. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | Migración `0017`, `transparency.service.ts`, contratos | Nuevas tablas/columnas y construcción jerárquica ordenada. |
| **RF-03, RF-13–RF-16** | `transparency.repository.ts`, `service.ts`, `routes.ts`, `transparency-manager.tsx` | CRUD/reorden de subsecciones con validaciones, auditoría y UI. |
| **RF-04** | `transparency-manager.tsx` | Botón “Agregar ítem” solo en cada subsección; sección solo “Agregar subsección”. |
| **RF-05, RF-11, RF-12** | `transparency-accordion.tsx`, `transparency.service.ts` | Acordeón exclusivo con secciones → subsecciones → ítems y ARIA existente. |
| **RF-06** | `transparency.service.ts`, `transparencia/[code]/page.tsx` | Detalle con `items` planos agregados de subsecciones. |
| **RF-07** | Migración, módulos API, páginas admin/públicas, nav, búsqueda, RBAC, seeds | Eliminación completa de Documentos y referencias. |
| **RF-08, RF-19, RF-30** | `media.ts` schema, `media.service.ts`, `media-upload-form.tsx`, `media-row-actions.tsx` | Columnas de documento, validaciones condicionales y UI de Medios. |
| **RF-09, RF-17** | `transparency.repository.ts`, `service.ts`, `transparency-manager.tsx` | Búsqueda/listado de medios y creación de ítems tipo `media`. |
| **RF-10, RF-18, RF-28, RF-32** | Contratos de transparencia, servicio, UI de enlace y render público | Validación de URL externa/interna, campos de enlace y atributos de enlace externo. |
| **RF-20, RF-21** | `transparency-accordion.tsx` | Estado `openId` exclusivo y toggle. |
| **RF-22, RF-23, RF-24** | `transparency-accordion.tsx` | Bloques de no aplica y mensajes de vacío por sección/subsección. |
| **RF-25** | `transparency.service.ts` | Filtro de visibilidad para contenido, medios y enlaces. |
| **RF-26, RF-27** | `transparency.service.ts` | Validación de existencia/eliminación y duplicados por subsección. |
| **RF-29** | `transparencia/page.tsx` | Estado de error actual con reintento. |
| **RF-31** | `transparency-accordion.tsx` | Descripción opcional de subsección en panel expandido. |

## 10. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contratos**
  - [x] Actualizar `packages/contracts/src/mission/transparency.ts` con subsecciones, landing jerárquico, detalle plano, ítems media/link y validación de URL.
  - [x] Actualizar `packages/contracts/src/media/index.ts` con campos de documento y validaciones.
  - [x] Eliminar `packages/contracts/src/content/documents.ts` y sus exports.
  - [x] Quitar `document` de `SEARCH_CONTENT_TYPES`.
- [x] **Fase 2: Base de datos y migración**
  - [x] Crear migración `0017` con `transparency_subsections`, cambios en `transparency_items`, columnas de `media` y eliminación de tablas `documents`/`document_versions` y permisos.
  - [x] Actualizar journal y esquema Drizzle; eliminar `schema/content/documents.ts`.
  - [x] Actualizar pruebas de esquema/integración de DB.
- [x] **Fase 3: API Transparencia**
  - [x] Implementar repositorio de subsecciones, ítems por subsección, medios y enlaces.
  - [x] Implementar servicio de subsecciones e ítems con validaciones, visibilidad y auditoría.
  - [x] Actualizar landing, listado admin y detalle con los nuevos contratos.
  - [x] Implementar búsqueda de medios y validación de enlaces en `searchContents`/creación de ítems.
  - [x] Actualizar rutas, controlador y OpenAPI.
- [x] **Fase 4: API Medios y eliminación de Documentos**
  - [x] Implementar persistencia/validación de campos de documento en Medios (repositorio, servicio, controlador).
  - [x] Eliminar `modules/documents`, registros en container/router, endpoints y tag OpenAPI.
  - [x] Limpiar `search.repository.ts`, `core/content/purge.ts`, `vitest.config.ts` y permisos RBAC.
  - [x] Actualizar pruebas de Medios, búsqueda, esquema y eliminar pruebas de Documentos.
- [x] **Fase 5: Admin Web**
  - [x] Reestructurar `transparency-manager.tsx` con subsecciones CRUD/reorden y ítems por subsección.
  - [x] Implementar diálogo de ítem con medio, enlace y contenido del portal.
  - [x] Actualizar página admin de Transparencia.
  - [x] Integrar campos de documento en Medios (subida, edición y listado).
  - [x] Eliminar páginas/features de Documentos, enlaces de navegación, dashboard, reportes, participación y roles.
- [x] **Fase 6: Portal Público**
  - [x] Actualizar `transparency-accordion.tsx` para subsecciones, ítems media/link y enlaces internos/externos.
  - [x] Mantener `/transparencia/[code]` con listado plano y ajustar etiqueta de tipo.
  - [x] Actualizar `lib/api/content.ts` y eliminar funciones de Documentos.
  - [x] Eliminar `/documentos/[slug]`, `/galeria/publicaciones`, enlaces y sitemap; actualizar búsqueda.
- [x] **Fase 7: Seeds y fixtures**
  - [x] Eliminar fixtures de Documentos y referencias en `seed-fixtures.ts`/`ids.ts`.
  - [x] Adaptar fixtures de Transparencia a subsecciones e ítems con `subsectionId`.
  - [x] Quitar permisos de Documentos del catálogo RBAC.
- [x] **Fase 8: Pruebas y verificación**
  - [x] Actualizar/crear pruebas unitarias de contratos, Transparencia, Medios, búsqueda y UI admin/pública.
  - [x] Actualizar e2e y accesibilidad de `/transparencia`.
  - [x] Ejecutar `pnpm openapi:generate`, `pnpm openapi:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm build` y `pnpm test:e2e`/`pnpm test:a11y` según disponibilidad de entorno.
  - [x] Verificar criterios de aceptación de la spec.
