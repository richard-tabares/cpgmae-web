# Plan de Implementación: 021 — Buscador desplegable desde el header del portal

**Espec de referencia:** `.specs/correcciones/021-buscador-desplegable-modal.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React Client Components, TypeScript estricto, Tailwind CSS, lucide-react, Motion, Zod, `@cpgmae/api-client`, Vitest/Testing Library y Playwright.
- **Componentes y módulos nuevos:**
  - `apps/web/src/features/search/header-search.tsx`: Client Component disparador. Renderiza el botón con apariencia de campo de búsqueda, muestra `q` de la URL o placeholder, controla apertura y conserva el estado de sesión del modal.
  - `apps/web/src/features/search/search-panel.tsx`: Client Component del panel modal superior con formulario, estados y resultados.
  - `apps/web/src/features/search/search-query.ts`: utilidades puras para leer valores de URL, validar con el contrato y construir la consulta de API.
  - `apps/web/src/features/search/search-api.ts`: cliente de navegador para consultar `/search` usando `createBrowserApi()` y `searchResponseSchema`.
  - `apps/web/src/features/search/use-search-session.ts`: hook de estado de la búsqueda del modal (valores, página, estado, respuesta, facetas, cancelación y persistencia en la misma página).
- **Modificaciones:**
  - `apps/web/src/components/layout/site-header.tsx`: reemplazar `<SearchForm compact />` por `<HeaderSearch />` envuelto en `<Suspense>`.
  - `apps/web/src/components/layout/search-form.tsx`: eliminar si queda sin referencias tras el reemplazo.
- **Sin cambios:**
  - `apps/web/src/app/(public)/buscar/page.tsx`, backend, `packages/contracts`, `packages/api-client`, `components/ui/dialog.tsx` y migraciones.
- **Pruebas:**
  - `apps/web/src/features/search/search-query.test.ts`.
  - `apps/web/src/features/search/search-api.test.ts`.
  - `apps/web/src/features/search/header-search.test.tsx`.
  - `e2e/public.spec.ts`.

## 2. Contratos de Datos y Esquemas

No se crean contratos nuevos. Se reutilizan:
- `searchQuerySchema` de `@cpgmae/contracts/search` para validar los filtros.
- `searchResponseSchema` para validar la respuesta del navegador.

```typescript
// search-query.ts
export type SearchFormValues = {
  q: string
  type: string
  section: string
  year: string
  from: string
  to: string
}

export function readSearchFormValues(params: URLSearchParams): SearchFormValues
export function toSearchCandidate(values: SearchFormValues): Record<string, string>
export function validateSearchForm(values: SearchFormValues): {
  success: boolean
  fieldErrors: Partial<Record<keyof SearchFormValues, string>>
  message?: string
}
export function buildSearchQuery(values: SearchFormValues, page: number): QueryParams
```

Reglas de implementación:
- `toSearchCandidate` omite cadenas vacías y recorta `q`.
- `validateSearchForm` ejecuta `searchQuerySchema.safeParse` con `page: '1'` y `pageSize: 10`; traduce errores de `q` y `to` a los mensajes de la spec.
- `buildSearchQuery` retorna `q`, `type`, `section`, `year`, `from`, `to`, `page` y `pageSize: 10` solo con valores no vacíos.
- No se construye ninguna URL de navegación ni se llama a `router.push`.
- Los campos Tipo y Sección usan `SEARCH_CONTENT_TYPES` y `SEARCH_SECTION_NAMES` para etiquetas base; tras la respuesta se agregan las facetas de `response.data.facets.type` y `response.data.facets.section` con su conteo, conservando el valor seleccionado aunque la faceta no esté presente.

`search-api.ts`:

```typescript
export async function searchPortal(
  query: QueryParams,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const api = createBrowserApi()
  const response = await api.get('/search', searchResponseSchema, { query, signal })
  if (response === null) throw new Error('La búsqueda no devolvió datos.')
  return response
}
```

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía:**
  - `SiteHeader` (Server Component)
    - `Suspense`
      - `HeaderSearch` (Client)
        - `useSearchParams`, `usePathname`, `useSearchSession`
        - Botón disparador con icono `Search`, placeholder o `q` de la URL, `aria-haspopup="dialog"` y `aria-expanded`
        - `SearchPanel`
          - `<dialog>` nativo con `showModal()` para foco atrapado, fondo inerte y Escape
          - Panel interno animado con Motion
          - Encabezado con título “Buscar en el portal” y botón cerrar X
          - Formulario con Texto, Tipo, Sección, Año, Desde, Hasta y botones “Buscar” y “Limpiar búsqueda”
          - Región de resultados dentro del mismo panel
- **Estado `useSearchSession`:**
  - `values`, `page`, `status: 'idle' | 'loading' | 'success' | 'error'`, `response: SearchResponse | null`, `fieldErrors`, `error`.
  - `search(values, page)`: valida; si falla asigna errores y no llama a la API; si es válido aborta una solicitud previa, pasa a `loading`, llama a `searchPortal` y guarda respuesta, página y facetas.
  - `goToPage(page)`: reutiliza los últimos valores válidos y llama a `search` sin cerrar el panel.
  - `reset()`: limpia valores, respuesta, facetas, errores y página.
  - `syncFromUrl()`: si no hay búsqueda previa, prellena desde `useSearchParams`; no ejecuta búsqueda.
  - La sesión vive en `HeaderSearch`, por lo que cerrar el modal no la pierde; el componente interno usa `key={pathname}` para reiniciar estado y abortar solicitudes al cambiar de ruta.
  - En desmontaje se aborta la solicitud activa.
- **Estados visuales del área de resultados:**
  - `idle`: `Alert` informativo con el aviso de mínimo dos caracteres o filtro.
  - `loading`: `LoadingState` y botón “Buscar” deshabilitado para evitar duplicados.
  - `error`: `Alert` de error y botón “Buscar” disponible para reintentar.
  - `success` sin elementos: `EmptyState` con el mensaje de vacío; el botón persistente “Limpiar búsqueda” del formulario queda disponible.
  - `success` con elementos: texto de total en `aria-live="polite"`, lista de tarjetas y paginación.
- **Tarjetas y paginación:**
  - Reutilizar el mismo contenido de `/buscar`: tipo, sección, fecha, título con `Link`, resumen y `SearchHighlight`.
  - Cada `Link` tiene `onClick={onClose}` para cerrar el panel al navegar al detalle.
  - Paginación con botones “Anterior” y “Siguiente” y texto “Página X de Y”; al pulsar se llama a `goToPage` y se hace scroll al inicio del área de resultados.
- **Comportamiento del panel:**
  - Apertura: `showModal()`, `document.body.style.overflow = 'hidden'`, foco al input Texto, `syncFromUrl()` solo si no hay sesión previa.
  - Animación: `motion.div` de `-100%` a `0` con tokens de duración/easing; `useReducedMotion()` desactiva la animación.
  - Posición: anclado a `top-0`, ancho completo; en pantallas grandes contenido centrado con `max-w-7xl`; altura máxima `calc(100dvh - 2rem)` y `overflow-y-auto`.
  - Cierre: X, evento `cancel` de Escape con `preventDefault`, y clic en el `<dialog>` cuando `event.target === dialog`. No navega; muestra/oculta el diálogo sin desmontar el estado de sesión.
  - Retorno de foco: guardar referencia al disparador y enfocarla al cerrar; limpiar overflow y listeners.
  - Envío: `onSubmit` del formulario con `preventDefault`; llama a `search(values, 1)`; Enter usa el mismo submit nativo.
  - Limpieza: el botón “Limpiar búsqueda” junto a “Buscar” llama a `reset()`, enfoca el campo Texto y no cierra el panel ni navega.
- **Accesibilidad:**
  - `aria-labelledby` al título del diálogo.
  - `role="alert"` para errores de validación y de API.
  - Icono X con nombre accesible “Cerrar”.
  - Foco visible con tokens existentes `focus-visible:focus-ring`.
  - Controles nativos `button`, `input`, `select`, `form`.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02, RF-03** | `site-header.tsx`, `header-search.tsx`, `search-panel.tsx` | Disparador en header; panel con los seis campos; ninguna operación llama a router ni modifica la URL. |
| **RF-04, RF-05** | `header-search.tsx`, `use-search-session.ts` | Apertura del diálogo y prellenado desde `useSearchParams` solo si no existe sesión previa. |
| **RF-06, RF-07** | `use-search-session.ts`, `search-api.ts`, `search-panel.tsx` | Submit/Enter validan y ejecutan `searchPortal`; render de resultados dentro del panel. |
| **RF-08** | `search-panel.tsx`, `use-search-session.ts` | Opciones de Tipo y Sección derivadas de facetas de la respuesta, preservando la selección. |
| **RF-09** | `search-panel.tsx`, `use-search-session.ts` | `goToPage` reutiliza filtros y página, manteniendo el diálogo abierto. |
| **RF-10** | `search-panel.tsx` | `Link` al detalle con `onClick` de cierre. |
| **RF-11** | `search-panel.tsx` | Cierre por X, Escape y fondo; retorno de foco al disparador. |
| **RF-12** | `header-search.tsx`, `use-search-session.ts` | Estado de sesión fuera del contenido condicional del diálogo; cerrar no lo destruye. |
| **RF-13** | `search-panel.tsx` | `<dialog>` modal, bloqueo de scroll y foco atrapado. |
| **RF-14, RF-15** | `header-search.tsx`, `search-panel.tsx` | `q` de URL en el disparador; selects con opciones por defecto y valor prellenado. |
| **RF-16, RF-17** | `search-panel.tsx`, `use-search-session.ts` | Cambios de campos solo actualizan estado local; `status: 'loading'` deshabilita envío. |
| **RF-18** | `header-search.tsx`, `use-search-session.ts` | Remonte con `key={pathname}` que aborta y reinicia el estado. |
| **RF-19, RF-20, RF-21** | `search-query.ts`, `search-panel.tsx` | Validación con `searchQuerySchema`; errores inline y bloqueo de la solicitud. |
| **RF-22** | `search-panel.tsx` | `EmptyState` cuando `items.length === 0`; el botón “Limpiar búsqueda” permanece en el formulario. |
| **RF-23** | `search-api.ts`, `use-search-session.ts`, `search-panel.tsx` | Captura de error, estado `error`, alerta y reintento con “Buscar”. |
| **RF-24** | `search-panel.tsx` | `useReducedMotion()` desactiva la animación de Motion. |
| **RF-25** | `search-panel.tsx` | Clases responsive de ancho completo, `max-h` y scroll interno. |
| **RF-26** | `search-panel.tsx`, `use-search-session.ts` | Botón “Limpiar búsqueda” llama a `reset()`, enfoca Texto y conserva panel abierto y URL. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Utilidades de consulta y API de navegador**
  - [x] Crear `search-query.ts` con `SearchFormValues`, `readSearchFormValues`, `toSearchCandidate`, `validateSearchForm` y `buildSearchQuery`.
  - [x] Crear `search-api.ts` con `searchPortal` usando `createBrowserApi`, `searchResponseSchema` y `AbortSignal`.
  - [x] Crear `search-query.test.ts` y `search-api.test.ts` cubriendo lectura de URL, omisión de vacíos, validaciones, query de API, página/tamaño y propagación de señal.

- [x] **Fase 2: Estado de sesión de búsqueda**
  - [x] Crear `use-search-session.ts` con estado de valores, página, carga, respuesta, error, facetas y cancelación.
  - [x] Implementar `search`, `goToPage`, `reset`, `syncFromUrl` y el reinicio por cambio de `pathname`.
  - [x] Verificar que cerrar el panel conserve el estado y que una nueva búsqueda aborte la anterior.

- [x] **Fase 3: Panel modal y resultados**
  - [x] Crear `search-panel.tsx` con `<dialog>`, Motion, encabezado, formulario, footer y área de resultados.
  - [x] Implementar apertura con `showModal()`, foco inicial en Texto, bloqueo de scroll, cierre por X/Escape/fondo y retorno de foco.
  - [x] Implementar animación con `useReducedMotion()` y layout responsive de panel superior.
  - [x] Renderizar estados `idle`, `loading`, `error`, `success`, `empty`, tarjetas con `SearchHighlight` y paginación interna.
  - [x] Agregar botón adicional “Limpiar búsqueda” junto a “Buscar” que limpia campos, resultados, facetas y errores sin cerrar el panel.
  - [x] Poblar selects con facetas tras la respuesta sin perder el valor seleccionado.
  - [x] Configurar enlaces de resultados para cerrar el panel al navegar al detalle.
  - [x] Crear `search-panel.test.tsx` con API mockeada: apertura, validaciones, búsqueda, resultados, paginación, facetas, vacío, error, limpieza adicional, cierre, foco y persistencia al reabrir.

- [x] **Fase 4: Integración en header**
  - [x] Crear `header-search.tsx` con `useSearchParams`, `usePathname`, botón disparador y montaje de `SearchPanel` conectado a `useSearchSession`.
  - [x] Actualizar `site-header.tsx` reemplazando `SearchForm compact` por `HeaderSearch` dentro de `Suspense`.
  - [x] Eliminar `search-form.tsx` si no conserva referencias y verificar con búsqueda en el repo.
  - [x] Crear `header-search.test.tsx` mockeando `next/navigation`: apertura sin navegación, término de URL, prellenado, sesión conservada y reinicio al cambiar de ruta.

- [x] **Fase 5: E2E y accesibilidad**
  - [x] Agregar en `e2e/public.spec.ts`: abrir panel sin cambiar URL, validar error, buscar y ver resultados dentro del diálogo, paginar, cerrar/reabrir conservando estado, cerrar por X/Escape/fondo, prellenado desde `/buscar?q=informe` y clic en resultado.
  - [x] Verificar con Playwright que la URL no cambia durante búsqueda, paginación ni cierre, y que el foco vuelve al disparador.

- [x] **Fase 6: Verificación final**
  - [x] Ejecutar `pnpm lint`.
  - [x] Ejecutar `pnpm typecheck`.
  - [x] Ejecutar pruebas unitarias de `@cpgmae/web`.
  - [x] Ejecutar `pnpm build`.
  - [x] Ejecutar `pnpm test:e2e` y revisar accesibilidad.
