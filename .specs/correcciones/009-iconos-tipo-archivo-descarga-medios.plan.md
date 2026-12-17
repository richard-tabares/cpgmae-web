# Plan de Implementación: 009 — Icono por tipo de archivo y descarga en el listado de Medios

**Espec de referencia:** `.specs/correcciones/009-iconos-tipo-archivo-descarga-medios.spec.md`

## 1. Arquitectura Técnica y Stack

- **Utilidad:** `apps/web/src/lib/media-icon.ts` con `resolveMediaIcon` y prueba `media-icon.test.ts`.
- **Página:** `apps/web/src/app/(admin)/gestion/(panel)/contenido/medios/page.tsx`.
- **Acciones:** `apps/web/src/features/admin/media/media-row-actions.tsx` y prueba `media-row-actions.test.tsx`.
- **API descarga:** `apps/api/src/modules/media/media.service.ts`, `media.controller.ts`, `media.routes.ts`.
- **OpenAPI:** `apps/api/src/modules/openapi/registry.ts` y snapshot generado.
- **Librerías:** `lucide-react`, `Icon`, `IconActionLink` (`native`).
- **Sin cambios** en contratos de datos de medios ni base de datos.

## 2. Contratos de Datos y Esquemas

```ts
// apps/web/src/lib/media-icon.ts
import type { LucideIcon } from 'lucide-react'
import type { Media } from '@cpgmae/contracts/media'

export function resolveMediaIcon(
  media: Pick<Media, 'kind' | 'mimeType' | 'extension'>,
): LucideIcon
```

Mapeo (en orden de evaluación):

| Condición | Icono lucide |
| :--- | :--- |
| `kind === 'image'` o `mimeType` inicia con `image/` | `FileImage` |
| `application/pdf` o extensión `pdf` | `FileText` |
| `wordprocessingml` / `msword` o extensión `doc`/`docx` | `FileType` |
| `spreadsheetml` / `ms-excel` o extensión `xls`/`xlsx` | `FileSpreadsheet` |
| Cualquier otro caso | `File` |

```ts
// apps/api/src/modules/media/media.service.ts
resolveAdminFile: async (id: string) => {
  // findByIdIncludingDeleted; si no existe -> NOT_FOUND
  // devuelve { path, mimeType, downloadName: row.originalName }
}
```

Endpoint: `GET /api/v1/admin/media/{id}/download`, permiso `media:read`, responde binario con `Content-Disposition: attachment; filename="<sanitized>"` y `Cache-Control: private, no-store`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `MediaPage` calcula por fila `const FileIcon = resolveMediaIcon(media)`.
  - Elimina `next/image` y el condicional `media.kind === 'image' && isPublic`.
  - Renderiza siempre `<span className="flex size-12 items-center justify-center rounded-sm bg-surface text-muted"><Icon icon={FileIcon} decorative /></span>` y mantiene nombre + MIME.
  - `MediaRowActions`: elimina el early return `if (!canWrite) return null`; agrega `IconActionLink` con `icon={Download}`, `label="Descargar"`, `native`, `href={`/api/v1/admin/media/${media.id}/download`}` siempre visible; envuelve Editar/Eliminar/Restaurar/PermanentDelete bajo `canWrite`/`canPurge`.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: icono de tipo en todas las filas y acción Descargar visible.
  - `Solo lectura`: Descargar visible; acciones de escritura ocultas.
  - `Público/Privado/Eliminado`: icono y descarga disponibles; insignias se conservan.
  - `Cargando` / `Sin Datos` / `Error`: sin cambios.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-02**, **RF-09** | `medios/page.tsx` | Render único de icono sin `<Image>` para toda fila. |
| **RF-03** | `Icon` | `decorative` y texto del nombre/MIME visible. |
| **RF-04** a **RF-08**, **RF-10** | `resolveMediaIcon` | Mapeo por MIME/extensión con `File` como respaldo. |
| **RF-11**, **RF-12** | `media-row-actions.tsx`, endpoint descarga | `IconActionLink` nativo al endpoint admin. |
| **RF-13** | `media-row-actions.tsx` | Descargar fuera del condicional `canWrite`. |
| **RF-14** | `media.service.ts` | `NOT_FOUND` si el medio o archivo no existe. |
| **RF-15** | `media.routes.ts` | Middleware `createRequirePermission(..., 'media:read')`. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Utilidad de iconos**
  - [x] Crear `apps/web/src/lib/media-icon.ts` con `resolveMediaIcon`.
  - [x] Crear `apps/web/src/lib/media-icon.test.ts` cubriendo imagen, PDF, Word, Excel y tipo desconocido.

- [x] **Fase 2: Endpoint admin de descarga**
  - [x] Implementar `resolveAdminFile` en `media.service.ts` usando `findByIdIncludingDeleted`.
  - [x] Agregar `download` en `media.controller.ts` con cabeceras `Content-Type`, `Content-Disposition: attachment` y `Cache-Control: private, no-store`.
  - [x] Registrar `GET /:id/download` con permiso `media:read` en `media.routes.ts`.
  - [x] Registrar el endpoint en `openapi/registry.ts` y regenerar snapshot (`pnpm openapi:generate`).
  - [x] Agregar pruebas en `media.service.test.ts` (privado, eliminado, inexistente) y prueba de ruta/permisos/cabeceras (`media.routes.test.ts`).

- [x] **Fase 3: Listado y acciones**
  - [x] Quitar `next/image`, `ImageOff` y la miniatura en `medios/page.tsx`.
  - [x] Usar `resolveMediaIcon` y el contenedor de icono de 48x48 px en todas las filas.
  - [x] Agregar acción Descargar con `Download`/`IconActionLink` nativo en `media-row-actions.tsx`.
  - [x] Mostrar Descargar también sin `media:write` y mantener ocultas las acciones de escritura.
  - [x] Agregar prueba de `media-row-actions` para visibilidad de Descargar y enlace.

- [x] **Fase 4: Verificación y cierre**
  - [x] Ejecutar `pnpm --filter @cpgmae/api lint`, `typecheck`, `test` y `openapi:check`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Revisar visualmente que ninguna fila cargue miniaturas y que la descarga funcione.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a `# Finalizadas`.
