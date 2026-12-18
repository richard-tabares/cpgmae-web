# Plan de Implementación: 019 — Búsqueda por coincidencia parcial en el portal público

**Espec de referencia:** `.specs/correcciones/019-busqueda-coincidencia-palabra.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Express 5, Drizzle ORM, PostgreSQL con `pg_trgm`/`unaccent`, Zod, Next.js App Router, React y Vitest.
- **Backend:**
  - `apps/api/src/core/search/query.ts`: agregar utilidades puras `splitSearchTerms`, `normalizeSearchText`, `escapeLikePattern` y `buildSearchHighlight`.
  - `apps/api/src/modules/search/search.repository.ts`: reemplazar los modos `fulltext`/`similarity` por `partial` y `filtered`. Construir condición OR de términos con `immutable_unaccent(lower(searchTextExpression)) LIKE '%' || término escapado || '%'`. Ordenar por coincidencia en título, luego cantidad de términos coincidentes, luego `publishedAt desc nulls last` y `title asc`. Devolver `title`, `summary` y `bodyText` para generar el resaltado en el servicio.
  - `apps/api/src/modules/search/search.service.ts`: usar `mode = q ? 'partial' : 'filtered'` sin fallback; dividir términos; calcular `highlight` con `buildSearchHighlight` y conservar `sanitizeSearchHighlight`. Mantener facetas, paginación y filtros.
- **Base de datos:**
  - Nueva migración `apps/api/src/db/migrations/0016_search_partial_trgm.sql` con índice GIN trigram sobre la expresión concatenada normalizada (`immutable_unaccent(lower(coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body_text,''))) gin_trgm_ops`) y su entrada en `apps/api/src/db/migrations/meta/_journal.json`.
- **Frontend:**
  - Nuevo `apps/web/src/components/content/search-highlight.tsx`: renderiza de forma segura el fragmento, interpretando únicamente `<mark>...</mark>` como elementos React y el resto como texto.
  - `apps/web/src/app/(public)/buscar/page.tsx`: reemplazar el render plano de `item.highlight` por `SearchHighlight`.
- **Contratos:** sin cambios en `packages/contracts/src/search/index.ts`.
- **Pruebas:**
  - `apps/api/src/core/search/query.test.ts`.
  - `apps/api/src/modules/search/search.service.test.ts`.
  - `apps/api/src/modules/search/search.integration.test.ts`.
  - `apps/web/src/components/content/search-highlight.test.tsx`.
  - `e2e/public.spec.ts`.

## 2. Contratos de Datos y Esquemas

Sin cambios en contratos públicos. Se mantiene `searchQuerySchema` (recorte, mínimo 2 caracteres sin filtros, máximo 200) y `searchResponseSchema`.

Utilidades internas a implementar:

```typescript
export function splitSearchTerms(query: string): string[]
export function normalizeSearchText(value: string): string
export function escapeLikePattern(term: string): string
export function buildSearchHighlight(input: {
  title: string
  summary: string | null
  bodyText: string
  terms: string[]
}): string
```

- `normalizeSearchText`: minúsculas y eliminación de diacríticos.
- `escapeLikePattern`: escapa `\`, `%` y `_`.
- `buildSearchHighlight`: conserva texto original, calcula posiciones normalizadas, selecciona un fragmento de hasta 300 caracteres alrededor de la primera coincidencia, marca todas las coincidencias con `<mark>` y se sanea con `sanitizeSearchHighlight`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía:**
  - `SearchPage`
    - `SearchForm` / formulario existente
    - `SearchHighlight` en cada resultado
- **Manejo de la Matriz de Estados:**
  - `Sin texto`: mismos estados y alertas actuales.
  - `Con texto`: búsqueda parcial, filtros y facetas existentes.
  - `Sin coincidencias`: mismo `EmptyState`.
  - `Error`: misma `Alert` de error.
- **`SearchHighlight`:**
  - Recibe el fragmento saneado.
  - Divide por etiquetas `<mark>`/`</mark>` y renderiza `<mark>` como elemento React sin `dangerouslySetInnerHTML`.
  - Conserva accesibilidad semántica del resaltado.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | `core/search/query.ts`, `search.repository.ts` | Normalización sin tildes/mayúsculas y condición `LIKE` parcial sobre texto concatenado. |
| **RF-03** | `core/search/query.ts`, `search.repository.ts` | `escapeLikePattern` antes de construir el patrón `LIKE`. |
| **RF-04** | `search.repository.ts` | Condición `OR` de un `LIKE` parcial por cada término. |
| **RF-05, RF-08, RF-13** | `search.repository.ts` | Expresión de orden con peso por coincidencia en título y conteo de términos coincidentes. |
| **RF-06** | `core/search/query.ts`, `search-highlight.tsx` | `buildSearchHighlight` y render seguro de `<mark>`. |
| **RF-07, RF-09** | `search.repository.ts`, `search.service.ts` | Filtros actuales combinados con el texto; modo `filtered` sin texto. |
| **RF-10** | `search.service.ts` | Resultado con total cero y facetas vacías. |
| **RF-11** | `packages/contracts/src/search/index.ts` | Sin cambios; validación existente se conserva. |
| **RF-12** | `apps/web/src/app/(public)/buscar/page.tsx` | Alerta de error existente sin cambios. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Utilidades de búsqueda parcial**
  - [x] Implementar `splitSearchTerms`, `normalizeSearchText`, `escapeLikePattern` y `buildSearchHighlight` en `apps/api/src/core/search/query.ts`.
  - [x] Añadir pruebas unitarias de normalización, escape literal y resaltado con tildes/mayúsculas.

- [x] **Fase 2: Repositorio y servicio**
  - [x] Cambiar `SearchMode` a `'partial' | 'filtered'` y eliminar ramas `fulltext`/`similarity`.
  - [x] Implementar condición OR parcial sobre título, resumen y cuerpo con patrón escapado.
  - [x] Implementar orden con prioridad de coincidencia en título y luego datos de publicación.
  - [x] Devolver textos crudos necesarios y generar `highlight` en `search.service.ts`.
  - [x] Eliminar el fallback por similitud y conservar filtros, visibilidad, facetas y paginación.

- [x] **Fase 3: Índice de base de datos**
  - [x] Crear migración `0016_search_partial_trgm.sql` con el índice GIN trigram de la expresión concatenada.
  - [x] Registrar la migración en `meta/_journal.json`.
  - [x] Aplicar migraciones en base de pruebas.

- [x] **Fase 4: Resaltado seguro en frontend**
  - [x] Crear `SearchHighlight` con render seguro de `<mark>`.
  - [x] Integrarlo en `apps/web/src/app/(public)/buscar/page.tsx`.

- [x] **Fase 5: Pruebas**
  - [x] Actualizar `search.service.test.ts`: modo `partial` en una sola llamada, sin fallback de similitud.
  - [x] Actualizar `search.integration.test.ts`: coincidencia parcial, sin tildes, OR de términos, prioridad de título, comodines literales, filtros, resultado vacío y exclusión de programados/eliminados/privados.
  - [x] Añadir prueba de `SearchHighlight` para coincidencia parcial, casos sin etiquetas y seguridad.
  - [x] Añadir caso e2e de búsqueda parcial en `/buscar`.

- [x] **Fase 6: Verificación**
  - [x] Ejecutar `pnpm lint`, `pnpm typecheck`, pruebas unitarias y de integración de API.
  - [x] Ejecutar pruebas web, build y `pnpm openapi:check`.
  - [x] Validar todos los criterios de aceptación de la spec.
