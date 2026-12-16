# Plan de Implementación: 001 — Actualización inmediata del portal y asociación de contenidos en Transparencia

**Spec de referencia:** `.specs/correcciones/correccion-transparencia-revalidacion.spec.md`
**Constitución:** `.specs/constitution.md`

## 1. Arquitectura Técnica y Stack

### Decisión principal de actualización inmediata
El portal público dejaba de reflejar cambios porque las lecturas de servidor hacia la API usaban una caché de 300 segundos con etiquetas, y la revalidación solo estaba conectada en páginas y noticias; Transparencia y el resto de módulos nunca invalidaban. Para cumplir RF-01 a RF-18 sin depender de cola, worker ni variables de revalidación, las lecturas públicas de servidor pasarán a `no-store`, de modo que cada carga consulte la API y el cambio persistido se vea en la siguiente petición en local y producción. El sitemap y el RSS también dejarán de usar revalidate de 300 segundos.

### Componentes y archivos
- **Caché de lecturas públicas:** `apps/web/src/lib/api/cache.ts`, `apps/web/src/lib/api/server.ts`
- **Sitemap y RSS:** `apps/web/src/app/sitemap.ts`, `apps/web/src/app/(public)/noticias/rss.xml/route.ts`
- **Revalidación BFF (compatibilidad):** `apps/web/src/app/bff/revalidate/route.ts`
- **Contrato de búsqueda:** `packages/contracts/src/search/index.ts`
- **Búsqueda API:** `apps/api/src/modules/search/search.repository.ts`, `apps/api/src/modules/search/search.service.ts`
- **Contratos Transparencia:** `packages/contracts/src/mission/transparency.ts`
- **Repositorio/Servicio/Controlador/Rutas Transparencia:**
  `apps/api/src/modules/transparency/transparency.repository.ts`,
  `apps/api/src/modules/transparency/transparency.service.ts`,
  `apps/api/src/modules/transparency/transparency.controller.ts`,
  `apps/api/src/modules/transparency/transparency.routes.ts`
- **Panel Transparencia:** `apps/web/src/features/admin/transparency/transparency-manager.tsx`
- **OpenAPI:** `apps/api/src/modules/openapi/registry.ts`, `apps/api/src/modules/openapi/openapi.snapshot.json`
- **Pruebas:** `apps/web/src/lib/api/cache.test.ts`, `apps/api/src/modules/search/search.integration.test.ts`,
  `apps/api/src/modules/transparency/transparency.service.test.ts`,
  `apps/web/src/features/admin/transparency/transparency-manager.test.tsx`,
  `packages/contracts/src/search/search.test.ts`, `packages/contracts/src/mission/mission.test.ts`

## 2. Contratos de Datos y Esquemas

### 2.1 Resultado de búsqueda con identificador real del contenido

```ts
export const searchResultSchema = z.object({
  id: uuidSchema,
  contentId: uuidSchema,
  type: searchContentTypeSchema,
  title: z.string(),
  summary: z.string().nullable(),
  url: z.string().min(1),
  publishedAt: isoDateTimeSchema.nullable(),
  category: z.string().nullable(),
  section: searchSectionSchema.nullable(),
  highlight: z.string(),
})
```

Regla: `id` sigue siendo el identificador del documento indexado; `contentId` es el identificador real del contenido que se enviará al asociar en Transparencia.

### 2.2 Búsqueda administrativa de contenido activo para Transparencia

```ts
export const transparencyActiveContentQuerySchema = z
  .object({
    contentType: transparencyContentTypeSchema,
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export const transparencyActiveContentSchema = z.object({
  contentId: uuidSchema,
  contentType: transparencyContentTypeSchema,
  title: z.string().min(1),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  status: z.enum(['draft', 'scheduled', 'published']),
  url: z.string().min(1),
})

export const transparencyActiveContentListResponseSchema =
  createItemEnvelopeSchema(z.object({ items: z.array(transparencyActiveContentSchema) }))
```

Criterio de estado:
- `published`: fecha nula o menor/igual al momento actual.
- `scheduled`: fecha futura.
- `draft`: sin fecha de publicación cuando el módulo maneje ese estado; si no, se conserva la regla de visibilidad existente.

## 3. Estrategia de Componentes y UI (React)

### 3.1 Lecturas públicas sin caché
- `createCachingFetch` deja de inyectar `next: { revalidate, tags }` y configura `cache: 'no-store'`.
- `createServerApi` mantiene sus opciones de autenticación por cookies, pero las lecturas públicas se crean sin revalidate.
- Las lecturas administrativas y de sesión ya usan `revalidate: 0`; se alinean a `no-store` para evitar cualquier caché residual.
- En `sitemap.ts` se elimina `export const revalidate = 300` y se fuerza generación dinámica.
- En RSS se reemplaza `next: { revalidate: 300, tags }` por `cache: 'no-store'` y se responde con `Cache-Control: no-store`.
- En `/bff/revalidate` se cambia `revalidateTag('content', 'max')` por `revalidateTag('content', { expire: 0 })` para que, si algo sigue encolando revalidación, expire de inmediato. La cola existente se conserva sin ser requisito de funcionamiento.

### 3.2 Selector de contenido activo en Transparencia
- `TransparencyManager` deja de llamar a `/search` público y llama a `GET /admin/transparency/content` con `contentType` y `q`.
- Cada resultado se renderiza como radio usando `result.contentId` como valor.
- La etiqueta muestra título, estado (Borrador/Programado/Publicado) y fecha si existe.
- Se muestra ayuda: el contenido en borrador o programado se verá en el portal cuando se publique.
- Al confirmar se envía `contentId: result.contentId`.
- Estados: `Idle`, `Loading` (búsqueda/guardado), `Success` (toast + refresh), `Empty` (sin resultados), `Error` (alert en español).
- Se conserva la validación de campos, confirmación de duplicados y manejo de errores existentes.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** (Ubicuo) | `apps/web/src/lib/api/cache.ts`, `server.ts`, `sitemap.ts`, RSS | `cache: 'no-store'` en lecturas públicas; sitemap y RSS sin revalidate de 300 s. |
| **RF-03** (Ubicuo) | Contratos y endpoint admin de contenido activo | Validar existencia activa sin filtrar por fecha de publicación. |
| **RF-04, RF-12** (Ubicuo/Estado) | `transparency.service.ts` + repositorio | Filtro público de fecha y visibilidad de medio; el panel conserva asociaciones no publicadas. |
| **RF-05** (Ubicuo) | Rutas de Transparencia | Reutilizar `transparency:read` y `transparency:write`. |
| **RF-06, RF-07, RF-11** (Evento) | `cache.ts`, `server.ts`, `transparency.service.ts` | Sin caché de datos pública; mutaciones persisten y la siguiente carga lee el estado actual. |
| **RF-08** (Evento) | Endpoint `/admin/transparency/content`, `TransparencyManager` | Búsqueda en contenido activo por tipo y texto, con estado y fecha. |
| **RF-09** (Evento) | Contrato de búsqueda + `TransparencyManager` + servicio | Exponer y usar `contentId` real en lugar de `search_documents.id`. |
| **RF-10** (Evento) | Filtro de visibilidad en `transparency.service.ts` | Evaluar fecha en cada carga al no haber caché. |
| **RF-13** (Estado) | `TransparencyManager` | Estado `working/searching`, botones deshabilitados. |
| **RF-14** (Error) | `transparency.service.ts` | `requireContent` distingue inexistente/eliminado de borrador/programado. |
| **RF-15** (Error) | `transparency.service.ts` | Aceptar contenido activo aunque `publishedAt` sea futuro o nulo; no exigir estado publicado. |
| **RF-16** (Error) | `transparency.service.ts` | Mantener conflicto por duplicado. |
| **RF-17** (Error) | `transparency.service.ts` | Contenido eliminado ausente del índice activo; ocultar en portal y permitir retiro administrativo. |
| **RF-18** (Error) | `TransparencyManager` | Estado vacío con texto explicativo. |
| **RF-19** (Opcional) | `transparency.service.ts` | Conservar visibilidad de fecha nula según regla actual. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [ ] **Fase 1: Actualización inmediata de lecturas públicas**
  - [ ] Modificar `apps/web/src/lib/api/cache.ts` para devolver `cache: 'no-store'` sin `next.revalidate` ni etiquetas.
  - [ ] Ajustar `apps/web/src/lib/api/server.ts` para que las lecturas públicas no apliquen `revalidate: 300` por defecto; mantener cookies en lecturas autenticadas.
  - [ ] Eliminar `export const revalidate = 300` en `apps/web/src/app/sitemap.ts` y forzar render dinámico.
  - [ ] Cambiar `apps/web/src/app/(public)/noticias/rss.xml/route.ts` a `cache: 'no-store'` y cabecera `Cache-Control: no-store`.
  - [ ] Actualizar `apps/web/src/app/bff/revalidate/route.ts` a `revalidateTag('content', { expire: 0 })`.
  - [ ] Crear/actualizar `apps/web/src/lib/api/cache.test.ts` verificando `no-store` y ausencia de revalidate de 300 s.

- [ ] **Fase 2: Identificador real del contenido en búsqueda**
  - [ ] Agregar `contentId` a `searchResultSchema` en `packages/contracts/src/search/index.ts` y actualizar pruebas de contrato.
  - [ ] Seleccionar `contentId` en `apps/api/src/modules/search/search.repository.ts`.
  - [ ] Mapear `contentId` en `toResult` de `apps/api/src/modules/search/search.service.ts`.
  - [ ] Actualizar pruebas de búsqueda y fixtures que construyen resultados.
  - [ ] Regenerar snapshot OpenAPI con `pnpm openapi:generate`.

- [ ] **Fase 3: Búsqueda de contenido activo para Transparencia**
  - [ ] Agregar esquemas de consulta y respuesta de contenido activo en `packages/contracts/src/mission/transparency.ts`.
  - [ ] Implementar en `transparency.repository.ts` consulta de contenidos activos por tipo y texto sobre el índice, sin filtros de visibilidad pública.
  - [ ] Implementar en `transparency.service.ts` el método de búsqueda administrativa y el cálculo de estado/fecha.
  - [ ] Cambiar `requireContent` para aceptar cualquier contenido activo no eliminado, manteniendo el mensaje de error solo para inexistente/eliminado.
  - [ ] Extender `findContents`/visibilidad para que documentos con medio privado o eliminado no se publiquen en el portal.
  - [ ] Agregar ruta `GET /admin/transparency/content` con permiso `transparency:read` en controlador y rutas.
  - [ ] Documentar la ruta en `registry.ts` y regenerar snapshot OpenAPI.

- [ ] **Fase 4: Panel de Transparencia**
  - [ ] Reemplazar en `TransparencyManager` la llamada a `/search` por `/admin/transparency/content`.
  - [ ] Usar `result.contentId` como valor de selección y en el payload de creación.
  - [ ] Mostrar estado, fecha y ayuda de publicación en los resultados.
  - [ ] Mantener estados de carga, vacío, éxito y error con mensajes en español.
  - [ ] Actualizar `transparency-manager.test.tsx` con `id` distinto de `contentId` para detectar regresiones.

- [ ] **Fase 5: Pruebas y verificación**
  - [ ] Ampliar `transparency.service.test.ts`: aceptar borrador/programado, rechazar inexistente/eliminado, ocultar no publicados, conservar duplicados y visibilidad pública.
  - [ ] Agregar prueba de integración de búsqueda administrativa de contenido activo.
  - [ ] Actualizar pruebas de repositorio/controlador de Transparencia afectadas.
  - [ ] Ejecutar `pnpm openapi:check`.
  - [ ] Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`.
  - [ ] Verificar manualmente en local: editar sección, asociar borrador/programado/publicado, publicar, eliminar y confirmar cambios inmediatos en portal.
