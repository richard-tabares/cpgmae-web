# Plan de Implementación: 024 — Búsqueda general desde las páginas de Transparencia

**Espec de referencia:** `.specs/correcciones/024-busqueda-general-transparencia.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React Client Components, TypeScript estricto, Tailwind CSS, lucide-react, Motion, Zod, `@cpgmae/api-client`, Vitest/Testing Library y Playwright.
- **Componentes y módulos nuevos:**
  - `apps/web/src/features/search/search-launcher.tsx`: Client Component reutilizable que encapsula el disparador, el estado de apertura, el `triggerRef`, la sesión `useSearchSession` y el montaje de `SearchPanel`.
  - `apps/web/src/features/transparency/transparency-search.tsx`: Client Component de Transparencia que renderiza `SearchLauncher` con `EMPTY_SEARCH_FORM_VALUES` y reinicio por `usePathname`, exponiendo variantes de estilo para el apartado de `/transparencia` y las acciones de `/transparencia/[code]`.
- **Modificaciones:**
  - `apps/web/src/features/search/header-search.tsx`: delegar el disparador y el panel a `SearchLauncher`, conservando la lectura de `useSearchParams`, el prellenado desde la URL y el reinicio por `pathname`.
  - `apps/web/src/app/(public)/transparencia/page.tsx`: renderizar `TransparencySearch` como apartado de búsqueda general debajo del `PageHeader`, tanto en el flujo normal como en el estado de error.
  - `apps/web/src/app/(public)/transparencia/[code]/page.tsx`: reemplazar el enlace `Buscar en esta sección` (`/buscar?section=...`) del `PageHeader` y del `EmptyState` por `TransparencySearch`, sin pasar el código de sección.
- **Sin cambios:**
  - `apps/web/src/features/search/search-panel.tsx`, `use-search-session.ts`, `search-query.ts` y `search-api.ts` se reutilizan sin modificar su contrato.
  - `apps/web/src/app/(public)/buscar/page.tsx`.
  - Backend (`apps/api`), contratos (`packages/contracts`), cliente API, migraciones y OpenAPI.
- **Pruebas:**
  - `apps/web/src/features/transparency/transparency-search.test.tsx`.
  - `apps/web/src/features/search/header-search.test.tsx` (debe seguir pasando sin cambios funcionales).
  - `e2e/public.spec.ts`.
  - `e2e/a11y.spec.ts` (ruta `/transparencia` existente y, opcionalmente, `/transparencia/info-entidad`).

## 2. Contratos de Datos y Esquemas

No se crean contratos nuevos. Se reutilizan:

- `searchQuerySchema` de `@cpgmae/contracts/search` para validar los filtros.
- `searchResponseSchema` para validar la respuesta de `GET /api/v1/search`.
- `EMPTY_SEARCH_FORM_VALUES` de `apps/web/src/features/search/search-query.ts` como estado inicial sin filtros.

```typescript
export type SearchLauncherProps = {
  urlValues: SearchFormValues
  triggerClassName?: string
  placeholder?: string
  idleTextClassName?: string
}
```

Reglas de implementación:

- `SearchLauncher` usa `useSearchSession(urlValues)` y `useState(false)` para `open`.
- Al abrir el modal no se llama a `router.push` ni se modifica la URL.
- `TransparencySearch` siempre pasa `EMPTY_SEARCH_FORM_VALUES` como `urlValues`, independientemente de los parámetros de la URL actual.
- `TransparencySearch` usa `usePathname()` como `key` del `SearchLauncher` para reiniciar sesión y filtros al cambiar de ruta.
- No se envía `section` salvo que el usuario lo seleccione manualmente en el modal.
- No se agregan campos, validaciones ni mensajes nuevos: se reutilizan los de `search-query.ts` y `search-panel.tsx`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía:**
  - `HeaderSearch` (Client Component)
    - Lee `useSearchParams` y `usePathname`.
    - Renderiza `SearchLauncher` con `urlValues` desde la URL y estilos de campo de búsqueda del header.
  - `TransparencySearch` (Client Component)
    - Lee `usePathname`.
    - Renderiza `SearchLauncher` con `urlValues = EMPTY_SEARCH_FORM_VALUES`.
    - Variante `bar`: botón/área de búsqueda con icono `Search` y texto “Buscar en el portal”, para `/transparencia`.
    - Variante `action`: botón con estilo de acción `border-border-control`, para acciones de `PageHeader` y `EmptyState` en `/transparencia/[code]`.
  - `SearchLauncher` (Client Component)
    - Botón disparador con `aria-haspopup="dialog"`, `aria-expanded` y `aria-label` configurable.
    - `SearchPanel` con `session`, `open`, `onClose` y `triggerRef`.
    - Mantiene el estado de la sesión fuera del contenido condicional del diálogo, por lo que cerrar y reabrir en la misma página conserva filtros y resultados.
- **Integración en `/transparencia`:**
  - Mantener el `PageHeader` y agregar `<TransparencySearch variant="bar" />` antes de `TransparencyAccordion`.
  - En el retorno de error de `getTransparency()`, conservar `Breadcrumbs`, `PageHeader` y `EmptyState`, y renderizar también `<TransparencySearch variant="bar" />`.
- **Integración en `/transparencia/[code]`:**
  - En `PageHeader.actions`, sustituir el `Link` a `/buscar?section=${section.code}` por `<TransparencySearch variant="action" />`.
  - En `EmptyState.action`, sustituir el enlace “Buscar en esta sección” por `<TransparencySearch variant="action" />`.
  - Mantener el resto de estados (`notApplicable`, listado de ítems) sin cambios.
  - No eliminar `Link` del archivo porque sigue usándose para los ítems de contenido.
- **Estados visuales del modal:**
  - Se heredan íntegramente de `SearchPanel`: `idle`, `loading`, `success`, `empty` y `error`, incluyendo validaciones, facetas, resaltado, paginación, “Limpiar búsqueda” y cierre con retorno de foco.
- **Accesibilidad:**
  - El disparador de Transparencia debe estar dentro de `<main>` y ser distinguible del disparador del header; usar texto visible “Buscar en el portal” y nombre accesible que indique búsqueda general.
  - El `SearchLauncher` delega en `SearchPanel` el `<dialog>`, foco inicial, foco atrapado, Escape, bloqueo de scroll, `aria-live`, `role="alert"`, `prefers-reduced-motion` y layout responsive.
  - Conservar `triggerRef` por instancia para devolver el foco al botón correcto (header o Transparencia) al cerrar.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | `transparency/page.tsx`, `transparency/[code]/page.tsx`, `transparency-search.tsx` | Render de `TransparencySearch` en el contenido de ambas páginas y apertura del `SearchPanel` compartido. |
| **RF-03** | `search-launcher.tsx`, `search-panel.tsx` | El disparador solo abre el diálogo; ninguna interacción modifica la URL ni navega. |
| **RF-04, RF-06** | `transparency-search.tsx`, `search-launcher.tsx` | `EMPTY_SEARCH_FORM_VALUES` como valores iniciales; sin `section` preseleccionada ni búsqueda automática. |
| **RF-05** | `search-launcher.tsx`, `transparency-search.tsx` | `open` activa `SearchPanel` con animación y `showModal()`. |
| **RF-07, RF-08** | `use-search-session.ts`, `search-api.ts`, `search-panel.tsx` | Reutilización directa de `searchPortal` y render de resultados/facetas/paginación. |
| **RF-09** | `search-panel.tsx` | Facetas de Tipo y Sección se agregan al `SearchPanel` existente sin cambios. |
| **RF-10** | `search-panel.tsx`, `use-search-session.ts` | `goToPage` conserva los filtros aplicados y mantiene el panel abierto. |
| **RF-11** | `search-panel.tsx` | Enlaces de resultado con `onClick={onClose}`. |
| **RF-12** | `search-launcher.tsx`, `search-panel.tsx` | `triggerRef` apunta al botón de Transparencia que abrió el panel y recupera el foco al cerrar. |
| **RF-13** | `search-launcher.tsx`, `use-search-session.ts` | Estado de sesión en `SearchLauncher` fuera del contenido condicional del diálogo. |
| **RF-14** | `search-panel.tsx`, `use-search-session.ts` | Botón existente “Limpiar búsqueda” ejecuta `reset()` y enfoca Texto. |
| **RF-15** | `transparency-search.tsx` | `key={pathname}` en `SearchLauncher` reinicia la sesión al cambiar de ruta. |
| **RF-16** | `search-panel.tsx` | `<dialog>` nativo con `showModal()`, bloqueo de scroll y foco atrapado. |
| **RF-17** | `search-panel.tsx`, `transparency-search.tsx` | Valores iniciales vacíos y selects con “Todos”/“Todas”. |
| **RF-18** | `search-panel.tsx`, `use-search-session.ts` | Cambios de campos solo actualizan estado local hasta pulsar “Buscar”. |
| **RF-19** | `use-search-session.ts`, `search-panel.tsx` | Estado `loading`, botón deshabilitado y aborto de solicitudes previas. |
| **RF-20** | `transparency/[code]/page.tsx` | `TransparencySearch` se renderiza en `PageHeader.actions` y en `EmptyState.action`, incluyendo secciones vacías o no aplica. |
| **RF-21, RF-22, RF-23** | `search-query.ts`, `search-panel.tsx` | Validación existente con `searchQuerySchema`; errores inline y bloqueo de la solicitud. |
| **RF-24** | `search-panel.tsx` | `EmptyState` cuando no hay resultados. |
| **RF-25** | `use-search-session.ts`, `search-panel.tsx` | Captura de error, alerta y reintento con “Buscar”. |
| **RF-26** | `transparency/page.tsx` | `TransparencySearch` se incluye también en el retorno de error de la carga de Transparencia. |
| **RF-27** | `search-panel.tsx` | `useReducedMotion()` desactiva la animación. |
| **RF-28** | `search-panel.tsx` | Clases responsive de ancho completo, `max-h` y scroll interno existentes. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Extraer el lanzador reutilizable del buscador**
  - [x] Crear `apps/web/src/features/search/search-launcher.tsx` extrayendo de `header-search.tsx` el estado `open`, `triggerRef`, `useSearchSession`, el botón disparador y el montaje de `SearchPanel`.
  - [x] Parametrizar `urlValues`, estilos/etiqueta del disparador y nombre accesible sin cambiar el comportamiento del buscador del header.
  - [x] Actualizar `header-search.tsx` para delegar en `SearchLauncher` conservando `useSearchParams`, `usePathname` y `key={pathname}`.
  - [x] Verificar que `header-search.test.tsx` y `search-panel.test.tsx` sigan pasando.

- [x] **Fase 2: Crear el disparador de Transparencia**
  - [x] Crear `apps/web/src/features/transparency/transparency-search.tsx` usando `EMPTY_SEARCH_FORM_VALUES` y `key={pathname}`.
  - [x] Implementar las variantes visuales `bar` (apartado de `/transparencia`) y `action` (acciones de `/transparencia/[code]`) reutilizando tokens existentes.
  - [x] Asegurar que no se pase ningún código de sección ni filtro preseleccionado y que no se lea `useSearchParams`.

- [x] **Fase 3: Integrar en las páginas públicas**
  - [x] En `apps/web/src/app/(public)/transparencia/page.tsx`, renderizar `TransparencySearch variant="bar"` debajo del `PageHeader` en el flujo normal y en el estado de error.
  - [x] En `apps/web/src/app/(public)/transparencia/[code]/page.tsx`, reemplazar el enlace `Buscar en esta sección` del `PageHeader` por `TransparencySearch variant="action"`.
  - [x] Reemplazar el enlace del `EmptyState` por `TransparencySearch variant="action"`.
  - [x] Verificar que ya no queden enlaces de búsqueda con `/buscar?section=` en páginas de Transparencia.

- [x] **Fase 4: Pruebas unitarias y E2E**
  - [x] Crear `apps/web/src/features/transparency/transparency-search.test.tsx` mockeando `search-api` y `next/navigation`: apertura del diálogo, campos vacíos/“Todos”/“Todas”, ausencia de búsqueda automática, submit con query sin `section`, resultados, cierre con retorno de foco y reinicio al cambiar de ruta.
  - [x] En `e2e/public.spec.ts`, agregar prueba en `/transparencia` y `/transparencia/info-entidad`: abrir el disparador dentro de `main`, verificar campos vacíos y URL intacta, buscar y ver resultados generales, cerrar y comprobar foco.
  - [x] Verificar accesibilidad con axe en `/transparencia` y, si aplica, `/transparencia/info-entidad`.

- [x] **Fase 5: Verificación final**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web build`.
  - [x] Ejecutar `pnpm test:e2e` y las pruebas de accesibilidad relevantes.
  - [x] Confirmar que no existen cambios en API, contratos, migraciones ni OpenAPI.
