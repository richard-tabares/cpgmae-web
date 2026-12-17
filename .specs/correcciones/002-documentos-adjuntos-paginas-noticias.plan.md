# Plan de Implementación: 002 — Documentos adjuntos en páginas y noticias

**Spec de referencia:** `.specs/correcciones/002-documentos-adjuntos-paginas-noticias.spec.md`
**Constitución:** `.specs/constitution.md`

## 1. Arquitectura Técnica y Stack

- **Base de datos:**
  - `apps/api/src/db/schema/content/attachments.ts`: tablas `page_documents` y `news_documents` con `page_id`/`news_id`, `media_id`, `title`, `position` y timestamps. Clave primaria compuesta por contenido + medio; `ON DELETE CASCADE` desde página/noticia y `ON DELETE RESTRICT` desde medio.
  - `apps/api/src/db/schema/content/index.ts`: exportar el nuevo esquema.
  - Migración Drizzle generada como `0013_...sql` y revisada antes de aplicar.
- **Contratos compartidos:**
  - `packages/contracts/src/content/attachments.ts`: esquemas Zod de entrada y salida reutilizables.
  - `packages/contracts/src/content/index.ts`: exportar adjuntos.
  - `packages/contracts/src/content/pages.ts` y `news.ts`: extender creación, actualización y respuesta con `documents`.
- **API:**
  - `apps/api/src/modules/media/media.repository.ts`: consultas de documentos públicos por IDs y conteo de referencias de páginas/noticias.
  - `apps/api/src/modules/media/media.service.ts`: validar documentos públicos de Medios y bloquear retiro, eliminación definitiva o cambio a privado cuando existan referencias.
  - `apps/api/src/modules/pages/pages.repository.ts` y `pages.service.ts`: persistir e hidratar adjuntos.
  - `apps/api/src/modules/news/news.repository.ts` y `news.service.ts`: persistir e hidratar adjuntos.
  - `apps/api/src/container.ts`: inyectar `MediaService` en `PagesService`.
  - `apps/api/src/modules/openapi/registry.ts` y snapshot OpenAPI.
- **Frontend:**
  - `apps/web/src/components/admin/content-documents-field.tsx`: selector, búsqueda, lista editable, reordenamiento y retiro.
  - `apps/web/src/components/content/document-attachments.tsx`: sección pública y de vista previa.
  - `apps/web/src/lib/format.ts`: centralizar `formatBytes` si no existe utilidad compartida.
  - `apps/web/src/features/admin/pages/page-form.tsx`: integrar el campo y enviar `documents`.
  - `apps/web/src/features/admin/news/news-form.tsx`: integrar el campo y enviar `documents`.
  - `apps/web/src/app/(public)/[...slug]/page.tsx` y `noticias/[slug]/page.tsx`: renderizar adjuntos.
  - Vistas previas administrativas de páginas y noticias: renderizar adjuntos.
- **Pruebas:**
  - `packages/contracts/src/content/content.test.ts`
  - `apps/api/src/modules/pages/pages.service.test.ts`, `pages.integration.test.ts`
  - `apps/api/src/modules/news/news.service.test.ts`, integración existente
  - `apps/api/src/modules/media/media.service.test.ts`
  - `apps/web/src/features/admin/pages/page-form.test.tsx`
  - `apps/web/src/features/admin/news/news-form.test.tsx`
  - Prueba nueva para `ContentDocumentsField` y `DocumentAttachments`.

## 2. Contratos de Datos y Esquemas

```ts
export const contentDocumentInputSchema = z
  .object({
    mediaId: uuidSchema,
    title: z.string().trim().min(1).max(200),
  })
  .strict()

export const contentDocumentsInputSchema = z
  .array(contentDocumentInputSchema)
  .max(20)
  .refine(
    (documents) => new Set(documents.map((document) => document.mediaId)).size === documents.length,
    'No se puede asociar dos veces el mismo documento.',
  )

export const contentDocumentSchema = z.object({
  mediaId: uuidSchema,
  title: z.string().min(1),
  originalName: z.string().min(1),
  mimeType: z.string().min(1),
  extension: z.string().min(1),
  sizeBytes: z.number().int().positive(),
})
```

Reglas de contrato:
- `createPageSchema` y `createNewsSchema`: agregar `documents: contentDocumentsInputSchema.optional()`.
- `updatePageSchema` y `updateNewsSchema`: agregar `documents: contentDocumentsInputSchema.optional()`. Si el campo se omite, los adjuntos existentes no cambian; si se envía `[]`, se eliminan todas las asociaciones.
- `pageSchema` y `newsSchema`: agregar `documents: z.array(contentDocumentSchema)`.
- Los listados también deben hidratar `documents`; se recomienda una consulta batch por IDs para evitar N+1.

## 3. Estrategia de Componentes y UI (React)

### 3.1 Campo reutilizable de documentos adjuntos

`ContentDocumentsField` será un Client Component con:
- Estado de lista ordenada `ContentDocumentInput[]`.
- Diálogo de selección con búsqueda por nombre, carga de `/admin/media?kind=document&visibility=public&pageSize=24&q=...`, estados de carga, vacío, error y reintento.
- Cada resultado muestra `originalName`, tipo/extensión y tamaño; deshabilita documentos ya agregados.
- Al agregar: append `{ mediaId, title: originalName }`, con máximo 20.
- Cada fila permite editar el título (`TextField` con `error`), subir, bajar y quitar. Los botones usan etiquetas accesibles con el título del documento.
- El orden se actualiza mediante `onChange`; no se modifica el archivo en Medios.
- Se usa después del editor de contenido en `PageForm` y `NewsForm`.

Integración en formularios:
- Inicializar `documents` desde `page?.documents` o `news?.documents`, mapeando solo `mediaId` y `title`.
- Enviar `documents` en el payload de creación y actualización.
- Mapear errores de rutas anidadas como `documents.0.title` al campo `documents` para mostrar el mensaje en la sección o fila correspondiente.
- Mantener los estados de guardado existentes y conservar la selección si el guardado falla.

### 3.2 Componente de presentación

`DocumentAttachments` será un componente de servidor/cliente sin estado propio:
- Si no recibe documentos, no renderiza nada.
- Renderiza una sección con encabezado “Documentos adjuntos”, lista ordenada y enlaces a `/api/v1/media/${mediaId}`.
- Usa el título personalizado como texto del enlace y muestra nombre original y tamaño como información complementaria.
- Se reutiliza en el detalle público de páginas/noticias y en las vistas previas administrativas.
- Sigue los patrones de accesibilidad existentes: encabezado de sección, lista semántica, foco visible y enlaces con texto descriptivo.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01–RF-06** | Contratos de adjuntos, tablas de asociación y servicios de páginas/noticias | Validar tipo, visibilidad, no eliminado, título, máximo 20, unicidad y orden antes de persistir. |
| **RF-07–RF-08, RF-23** | `DocumentAttachments`, páginas públicas | Renderizar sección solo con adjuntos públicos y no eliminados. |
| **RF-09–RF-10, RF-27, RF-34** | `media.service.ts`, `media.repository.ts` | Contar referencias en `page_documents` y `news_documents`; rechazar retiro, purga o cambio a privado con conflicto. |
| **RF-11–RF-12** | Servicios y rutas existentes | No cambiar permisos; quitar asociación no elimina el archivo de Medios. |
| **RF-13–RF-18** | `ContentDocumentsField` | Diálogo de selección, búsqueda, título por defecto, edición, reordenamiento y retiro. |
| **RF-19–RF-22** | Repositorios/servicios, formularios y vistas previas | Persistencia atómica por transacción, precarga en edición y renderizado en vista previa. |
| **RF-24** | `pages.service.ts`, `news.service.ts` | Mantener la revalidación existente al guardar contenido; la siguiente carga pública refleja los adjuntos. |
| **RF-25–RF-26, RF-37** | UI y filtros públicos | Estados de carga, contenido sin adjuntos y filtrado de medios no disponibles. |
| **RF-28–RF-33, RF-35–RF-36** | Servicios, UI y contratos | Mensajes de validación y estados de error/vacío del selector y del guardado. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [ ] **Fase 1: Contratos y base de datos**
  - [ ] Crear `packages/contracts/src/content/attachments.ts` con esquemas de entrada/salida.
  - [ ] Extender `createPageSchema`, `updatePageSchema`, `pageSchema`, `createNewsSchema`, `updateNewsSchema` y `newsSchema` con `documents`.
  - [ ] Exportar los nuevos esquemas desde `packages/contracts/src/content/index.ts`.
  - [ ] Crear las tablas `page_documents` y `news_documents` en `apps/api/src/db/schema/content/attachments.ts` y exportarlas.
  - [ ] Generar y revisar la migración con `pnpm --filter @cpgmae/api db:generate`; aplicar con `pnpm db:migrate`.
  - [ ] Actualizar pruebas de contratos para límites, duplicados y forma de respuesta.

- [ ] **Fase 2: API de medios y referencias**
  - [ ] Agregar a `media.repository.ts` la consulta de medios públicos de tipo documento por IDs y el conteo de referencias en `page_documents`/`news_documents`.
  - [ ] Agregar a `media.service.ts` la validación de documentos públicos y los bloqueos de retiro, eliminación definitiva y cambio a privado.
  - [ ] Extender `countDocumentReferences` y `countAllReferences` para incluir las nuevas asociaciones.
  - [ ] Actualizar las pruebas unitarias de medios.

- [ ] **Fase 3: Persistencia de adjuntos en páginas y noticias**
  - [ ] Implementar en `pages.repository.ts` la creación/actualización transaccional de página y adjuntos, y la hidratación batch respetando `position`.
  - [ ] Implementar el mismo soporte en `news.repository.ts`.
  - [ ] Inyectar `MediaService` en `PagesService` desde `container.ts`.
  - [ ] Validar en `pages.service.ts` y `news.service.ts` los documentos recibidos antes de persistir.
  - [ ] Manejar la semántica de actualización: campo omitido conserva adjuntos; arreglo vacío elimina asociaciones.
  - [ ] Mapear las asociaciones a `contentDocumentSchema` en las respuestas administrativas y públicas.
  - [ ] Incluir solo medios públicos y no eliminados en respuestas públicas.
  - [ ] Actualizar pruebas unitarias e integración de páginas, noticias y medios.

- [ ] **Fase 4: Interfaz administrativa**
  - [ ] Crear `ContentDocumentsField` con selector, búsqueda, estados, títulos editables, reordenamiento, retiro y máximo 20.
  - [ ] Integrarlo en `PageForm` y `NewsForm`, inicializando y enviando `documents`.
  - [ ] Ajustar el mapeo de errores anidados para `documents`.
  - [ ] Crear `DocumentAttachments` y centralizar `formatBytes` si aplica.
  - [ ] Renderizar adjuntos en las vistas previas administrativas de páginas y noticias.
  - [ ] Actualizar pruebas de `PageForm`, `NewsForm` y agregar pruebas de los componentes nuevos.

- [ ] **Fase 5: Sitio público y documentación**
  - [ ] Renderizar “Documentos adjuntos” debajo del contenido en `(public)/[...slug]/page.tsx`.
  - [ ] Renderizar la misma sección en `(public)/noticias/[slug]/page.tsx`.
  - [ ] Verificar que no se muestre nada cuando no hay adjuntos o cuando no son públicos.
  - [ ] Actualizar OpenAPI con `pnpm openapi:generate` y verificar con `pnpm openapi:check`.

- [ ] **Fase 6: Verificación final**
  - [ ] Probar manualmente creación y edición de página y noticia con dos documentos, reordenamiento, cambio de título y retiro.
  - [ ] Verificar que el detalle público y la vista previa muestran los enlaces en el orden guardado.
  - [ ] Verificar bloqueos en Medios: retiro, eliminación definitiva y cambio a privado mientras existe asociación.
  - [ ] Verificar que tras quitar la asociación el medio vuelve a permitir las operaciones según las reglas existentes.
  - [ ] Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm openapi:check`.
