# Plan de Implementación: 026 — Directorio institucional

**Espec de referencia:** `.specs/correcciones/026-directorio-institucional.spec.md`

## 1. Arquitectura Técnica y Stack

- **Base de datos:** PostgreSQL + Drizzle ORM. Nueva tabla `directory_entries` en `apps/api/src/db/schema/content/directories.ts`; migración `apps/api/src/db/migrations/0019_directory_entries.sql` y actualización de `meta/_journal.json`.
- **Contratos:** `packages/contracts/src/content/directories.ts`, exportado desde `packages/contracts/src/content/index.ts`.
- **Backend:** nuevo módulo `apps/api/src/modules/directories/{directories.repository,directories.service,directories.controller,directories.routes}.ts`; registro en `container.ts`, `api-router.ts` y `openapi/registry.ts`.
- **Permisos:** `directories:read` y `directories:write` en `apps/api/src/db/seed/rbac-catalog.ts`; etiqueta en `apps/web/src/features/admin/roles/role-permissions-form.tsx`.
- **Frontend público:** `apps/web/src/app/(public)/institucional/directorio/page.tsx`, componentes de tarjeta en `apps/web/src/features/institutional/institutional-directory.tsx`, lectura mediante `getAllDirectoryEntries` en `apps/web/src/lib/api/content.ts`.
- **Frontend administrativo:** `apps/web/src/app/(admin)/gestion/(panel)/contenido/directorio/page.tsx` y `apps/web/src/features/admin/directories/directory-manager.tsx`.
- **Navegación:** `apps/web/src/lib/navigation.ts`, `apps/api/src/db/seed/catalogs/navigation.ts`, `apps/api/src/db/seed/seed-navigation.ts`, `apps/web/src/components/layout/admin-nav.ts` y `admin-sidebar.tsx`.
- **Pruebas:** Vitest para contratos, servicio, integración de API y componentes; pruebas de accesibilidad y E2E según la infraestructura disponible.

## 2. Contratos de Datos y Esquemas

```typescript
import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from './shared.js'

export const directoryEntrySchema = z.object({
  id: uuidSchema,
  dependency: z.string().min(1),
  name: z.string().min(1),
  address: z.string().nullable(),
  phone: z.string().min(1),
  email: z.email(),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const directoryEntryListQuerySchema = paginationQuerySchema
  .extend({
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicDirectoryEntryListQuerySchema = paginationQuerySchema.strict()

export const createDirectoryEntrySchema = z
  .object({
    dependency: z.string().trim().min(1).max(200),
    name: z.string().trim().min(1).max(200),
    address: z.string().trim().max(300).nullable().optional(),
    phone: z
      .string()
      .trim()
      .min(7)
      .max(30)
      .regex(/^[0-9+()\s-]+$/, 'El teléfono solo permite dígitos, +, espacios, guiones y paréntesis.'),
    email: z.email().max(254),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const updateDirectoryEntrySchema = z
  .object({
    dependency: z.string().trim().min(1).max(200).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    address: z.string().trim().max(300).nullable().optional(),
    phone: z
      .string()
      .trim()
      .min(7)
      .max(30)
      .regex(/^[0-9+()\s-]+$/, 'El teléfono solo permite dígitos, +, espacios, guiones y paréntesis.')
      .optional(),
    email: z.email().max(254).optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const reorderDirectoryEntriesSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: uuidSchema,
            position: z.number().int().min(0),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()

export const directoryEntryResponseSchema = createItemEnvelopeSchema(directoryEntrySchema)
export const directoryEntryListResponseSchema = createListEnvelopeSchema(directoryEntrySchema)

export type DirectoryEntry = z.infer<typeof directoryEntrySchema>
export type CreateDirectoryEntryInput = z.infer<typeof createDirectoryEntrySchema>
export type UpdateDirectoryEntryInput = z.infer<typeof updateDirectoryEntrySchema>
export type ReorderDirectoryEntriesInput = z.infer<typeof reorderDirectoryEntriesSchema>
```

- El servicio normaliza `address` vacía o con solo espacios a `null`.
- El servicio asigna como posición inicial la posición máxima activa más uno cuando no se envía `position`.
- Los mensajes de validación se escriben en español y se reutilizan desde el contrato compartido.

## 3. Base de Datos y Migración

Migración `0019_directory_entries.sql`:

1. Crear `directory_entries`:
   - `id uuid primary key default uuidv7()`.
   - `dependency text not null`.
   - `name text not null`.
   - `address text`.
   - `phone text not null`.
   - `email text not null`.
   - `position integer not null default 0`.
   - `created_at`, `updated_at`, `deleted_at`.
   - `CHECK ("position" >= 0)`.
   - Índices por `position`, `(deleted_at, position)` y `dependency`.
2. Agregar trigger `set_updated_at()` sobre `directory_entries`.
3. Insertar condicionalmente el ítem de menú `institucional-directorio` (`id = 01900000-0000-7000-8000-00000000013c`, padre `01900000-0000-7000-8000-00000000012c`, menú `01900000-0000-7000-8000-000000000064`, url `/institucional/directorio`, posición 6) solo si existe el menú de cabecera, con `ON CONFLICT (id) DO NOTHING`. En bases nuevas el seed se encarga de crearlo.
4. Actualizar `apps/api/src/db/migrations/meta/_journal.json`.

Esquema Drizzle:

- `apps/api/src/db/schema/content/directories.ts` con `directoryEntries`.
- Exportar desde `apps/api/src/db/schema/content/index.ts`.
- Actualizar `apps/api/src/db/schema.integration.test.ts` si la lista de tablas esperadas es explícita.

Seed de navegación:

- Agregar ítem `institucional-directorio` en `HEADER_ITEMS` con etiqueta “Directorio institucional”, URL `/institucional/directorio`, posición 6 y padre `institucional`.
- Actualizar `apps/api/src/db/seed/catalogs/catalogs.test.ts` para validar la presencia y ubicación del ítem.
- El seed es idempotente y actualiza el ítem existente mediante `onConflictDoUpdate`.

## 4. API — Módulo de Directorio

### Repositorio (`directories.repository.ts`)

- `list(filters)` con paginación, filtro `includeDeleted` y orden por `position`, `createdAt`.
- `findById(id)`.
- `maxPosition()` sobre registros activos.
- `create(values)`.
- `update(id, patch)`.
- `softDelete(id)` y `restore(id)`.
- `reorder(entries)` actualizando posición y `updatedAt`.

### Servicio (`directories.service.ts`)

- `toEntry(row)` convierte timestamps a ISO y mantiene `deletedAt` nullable.
- `listAdmin(query)` devuelve listado paginado con metadatos uniformes.
- `listPublic(query)` devuelve únicamente registros con `deletedAt = null`.
- `getById(id)` devuelve `NOT_FOUND` si no existe.
- `create(input, actor)`:
  - normaliza dirección vacía a `null`;
  - asigna posición automática si no se envía;
  - registra auditoría `directory_entry.created`.
- `update(id, input, actor)`:
  - rechaza `NOT_FOUND` y `CONFLICT` si está retirado;
  - normaliza dirección;
  - registra auditoría `directory_entry.updated`.
- `delete(id, actor)`:
  - retiro lógico;
  - registra auditoría `directory_entry.deleted`.
- `restore(id, actor)`:
  - restaura si está retirado;
  - registra auditoría `directory_entry.restored`.
- `reorder(input, actor)`:
  - rechaza ids repetidos;
  - rechaza registros inexistentes o retirados;
  - persiste posiciones y registra auditoría `directory_entry.reordered`.

### Controlador y rutas

- `GET /api/v1/directories`: listado público paginado, sin registros retirados.
- `GET /api/v1/admin/directories`: listado administrativo; permiso `directories:read`.
- `POST /api/v1/admin/directories`: crear; permiso `directories:write`.
- `GET /api/v1/admin/directories/:id`: detalle; permiso `directories:read`.
- `PATCH /api/v1/admin/directories/:id`: editar; permiso `directories:write`.
- `DELETE /api/v1/admin/directories/:id`: retirar; permiso `directories:write`.
- `POST /api/v1/admin/directories/:id/restore`: restaurar; permiso `directories:write`.
- `PUT /api/v1/admin/directories/order`: reordenar; permiso `directories:write`.
- Validar respuestas de salida con los esquemas compartidos.
- Registrar en `container.ts` y montar routers en `http/api-router.ts`.

### OpenAPI y permisos

- Agregar tag `Directorio institucional` y operaciones en `modules/openapi/registry.ts`.
- Regenerar `openapi.snapshot.json` con `pnpm --filter @cpgmae/api openapi:generate`.
- Agregar `directories:read` y `directories:write` a `BASE_PERMISSIONS`.
- Agregar `directories: 'Directorio institucional'` a `RESOURCE_LABELS` en `role-permissions-form.tsx`.
- Ejecutar `pnpm db:seed` para sincronizar permisos y navegación en bases existentes.

## 5. Frontend Público

### Página y datos

- Crear `apps/web/src/lib/api/content.ts` → `getAllDirectoryEntries()`:
  - obtiene páginas de hasta 100 registros hasta completar `totalPages`;
  - usa tags de caché `['directories']`;
  - retorna `null` si falla la carga para distinguir error de lista vacía.
- Crear `apps/web/src/app/(public)/institucional/directorio/page.tsx`:
  - `metadata` SEO con ruta `/institucional/directorio`;
  - breadcrumbs Inicio → Institucional → Directorio institucional;
  - `PageHeader` con título “Directorio institucional”;
  - estado de error con enlace de reintento cuando la carga falla;
  - `EmptyState` cuando no hay registros;
  - grilla de tarjetas en `apps/web/src/features/institutional/institutional-directory.tsx`.

### Tarjetas

- Cada tarjeta es un `<article>` con:
  - dependencia como `h2`;
  - nombre del contacto;
  - dirección solo si no es nula;
  - teléfono como enlace `tel:` limpiando espacios para el href;
  - email como enlace `mailto:`.
- Usar iconos decorativos de `lucide-react` con `aria-hidden`.
- Sin búsqueda, filtros ni agrupación.

### Navegación y rutas

- Agregar `{ label: 'Directorio institucional', href: '/institucional/directorio' }` al final de los hijos de Institucional en `apps/web/src/lib/navigation.ts`.
- Agregar el enlace a la landing `/institucional`.
- Agregar `/institucional/directorio` a `staticRoutes` en `apps/web/src/app/sitemap.ts`.
- Actualizar seed de navegación y migración condicional descritos en la sección 3.

## 6. Frontend Administrativo

### Página

- Crear `apps/web/src/app/(admin)/gestion/(panel)/contenido/directorio/page.tsx`:
  - requiere sesión administrativa;
  - valida `directories:read`;
  - lee listado administrativo con `readAdmin('/admin/directories', directoryEntryListResponseSchema, { page, pageSize: 100, includeDeleted })`;
  - calcula `canWrite = hasPermission(session, 'directories:write')`;
  - muestra `PageHeader`, contador, `ListFilters` solo con checkbox “Incluir retirados” (sin búsqueda) y `DirectoryManager`;
  - paginación con `Pagination`.

### Componente `DirectoryManager`

- Formulario de creación con campos:
  - Dependencia (obligatorio).
  - Nombre (obligatorio).
  - Dirección (opcional).
  - Teléfono (obligatorio).
  - Email (obligatorio).
- Validación con `createDirectoryEntrySchema` y `updateDirectoryEntrySchema` antes de enviar.
- Crear mediante `adminMutate(api.post('/admin/directories', ...))`.
- Editar en `Dialog` con formulario precargado y `PATCH`.
- Retirar con `ConfirmDialog` y `DELETE`; restaurar con `POST /:id/restore`.
- Reordenar con botones Subir/Bajar enviando `PUT /admin/directories/order` con las posiciones reordenadas.
- Ordenar el listado por `position` y luego por fecha de creación.
- Mostrar estado vacío, alerta de solo lectura y errores de campo/servidor.
- Reutilizar `TextField`, `Table`, `Badge`, `Dialog`, `ConfirmDialog`, `IconActionButton`, `useToast` y `getFieldErrors`.

### Navegación administrativa

- Agregar `directory` a `AdminIconName` y el icono correspondiente en `admin-sidebar.tsx`.
- Agregar ítem en `ADMIN_NAV` grupo `Contenido` después de Participación:
  - href `/gestion/contenido/directorio`;
  - label “Directorio institucional”;
  - icon `directory`;
  - permission `directories:read`.
- Actualizar `admin-nav.test.ts` para reflejar el nuevo ítem y el filtrado por permiso.

## 7. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02, RF-03** | `contracts/content/directories.ts` | Esquemas Zod compartidos y validación en cliente/servidor. |
| **RF-04, RF-05** | `directories.repository.ts` / `directories.service.ts` | Orden por `position`, `createdAt` y filtro `deletedAt is null` público. |
| **RF-06, RF-07** | `institutional-directory.tsx` | Tarjetas semánticas y enlaces `tel:`/`mailto:`. |
| **RF-08** | `lib/navigation.ts`, seed y migración | Subítem en menú Institucional. |
| **RF-09** | `admin-nav.ts` | Ítem en Contenido después de Participación. |
| **RF-10** | `directories.routes.ts`, página admin | `createRequirePermission` y `hasPermission`. |
| **RF-11** | `directories.service.ts` | `audit.record` en cada mutación. |
| **RF-12 a RF-16** | `directories.service.ts`, `directory-manager.tsx` | Endpoints, handlers y actualización del listado. |
| **RF-17, RF-18** | página pública | Carga paginada completa y `EmptyState`. |
| **RF-19, RF-20** | `directory-manager.tsx` | Prop `canWrite`, estados de carga y botones deshabilitados. |
| **RF-21** | página pública | Tratamiento de error con enlace de reintento. |
| **RF-22** | `directory-manager.tsx` | `getFieldErrors` y errores bajo inputs. |
| **RF-23 a RF-25** | `directories.service.ts` | Errores `NOT_FOUND`, `CONFLICT` y `VALIDATION_ERROR`. |
| **RF-26** | `institutional-directory.tsx` | Render condicional de dirección. |
| **RF-27** | `directory-manager.tsx` | Filtro de retirados y acción restaurar. |
| **RF-28** | `directories.service.ts` | Respeto de posición explícita al crear. |

## 8. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Base de datos, contratos y permisos**
  - [x] Crear esquema Drizzle `directoryEntries` y exportarlo.
  - [x] Crear migración `0019_directory_entries.sql` y actualizar journal.
  - [x] Agregar ítem de navegación al seed y migración condicional.
  - [x] Crear contratos Zod y exportarlos.
  - [x] Agregar permisos `directories:read` y `directories:write`.
  - [x] Escribir pruebas unitarias de contratos.

- [x] **Fase 2: Servicio y API**
  - [x] Implementar repositorio.
  - [x] Implementar servicio con auditoría, validaciones y paginación.
  - [x] Implementar controlador y rutas públicas/administrativas.
  - [x] Registrar en contenedor, router y OpenAPI.
  - [x] Escribir pruebas de servicio e integración.

- [x] **Fase 3: Portal público**
  - [x] Agregar `getAllDirectoryEntries` en `lib/api/content.ts`.
  - [x] Crear componente `InstitutionalDirectory`.
  - [x] Crear página `/institucional/directorio`.
  - [x] Actualizar navegación, landing institucional y sitemap.
  - [x] Escribir pruebas del componente público.

- [x] **Fase 4: Panel administrativo**
  - [x] Crear página `/gestion/contenido/directorio`.
  - [x] Crear `DirectoryManager`.
  - [x] Actualizar `ADMIN_NAV` e iconos.
  - [x] Actualizar etiqueta de permisos de roles.
  - [x] Escribir pruebas de componente y navegación.

- [x] **Fase 5: Verificación**
  - [x] Regenerar snapshot OpenAPI.
  - [x] Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
  - [ ] Ejecutar pruebas de integración y accesibilidad aplicables.
  - [x] Revisar que todas las tareas y RF de la spec queden cubiertos.
