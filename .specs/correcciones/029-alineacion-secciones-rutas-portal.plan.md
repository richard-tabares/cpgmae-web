# Plan de Implementación: 029-Alineación de secciones y rutas del portal

**Espec de referencia:** `.specs/correcciones/029-alineacion-secciones-rutas-portal.spec.md`

## 1. Arquitectura Técnica y Stack

- **Catálogo compartido:** `packages/contracts/src/content/routes.ts`
  - Define secciones, etiquetas, prefijos, rutas estáticas y slugs reservados.
  - Exporta helpers para validación reutilizable por API y web.
- **Contratos de páginas:** `packages/contracts/src/content/pages.ts`
  - Usa las secciones del catálogo y reexporta etiquetas/helpers.
- **Contratos de búsqueda:** `packages/contracts/src/search/index.ts`
  - Deriva `SEARCH_SECTION_NAMES` desde el catálogo común y añade claves propias del buscador.
- **API de páginas:** `apps/api/src/modules/pages/pages.service.ts`
  - Valida colisiones antes de crear/actualizar y mantiene `pagePath`.
- **API de menús:** `apps/api/src/modules/menus/menus.service.ts`
  - Sustituye `BASE_INTERNAL_ROUTES` por `isKnownPublicRoute` del catálogo.
- **Base de datos:** `apps/api/src/db/migrations/0021_align_section_codes.sql`
  - Actualiza la función `sync_search_documents()` para clasificar eventos y FAQs como `atencion-y-servicios`.
- **Panel web:** `apps/web/src/features/admin/pages/page-form.tsx`, `apps/web/src/app/(admin)/gestion/(panel)/contenido/paginas/page.tsx`
  - Eliminan etiquetas locales y consumen el catálogo compartido.
- **Etiquetas de búsqueda:** `apps/web/src/lib/content-labels.ts`
  - Usa los nombres actualizados de `SEARCH_SECTION_NAMES`.

## 2. Contratos de Datos y Esquemas

```ts
export const PAGE_SECTION_DEFINITIONS = [
  { value: 'institucional', label: 'Institucional' },
  { value: 'transparencia', label: 'Transparencia' },
  { value: 'atencion-y-servicios', label: 'Atención y Servicios' },
  { value: 'participa', label: 'Participa' },
  { value: 'planes-y-proyectos', label: 'Planes y Proyectos' },
  { value: 'datos-abiertos', label: 'Datos abiertos' },
  { value: 'politicas', label: 'Políticas' },
  { value: 'otra', label: 'Otra' },
] as const

export const PAGE_SECTIONS = [
  'institucional',
  'transparencia',
  'atencion-y-servicios',
  'participa',
  'planes-y-proyectos',
  'datos-abiertos',
  'politicas',
  'otra',
] as const

export type PageSection = (typeof PAGE_SECTIONS)[number]

export const PAGE_SECTION_LABELS: Record<PageSection, string> = {
  institucional: 'Institucional',
  transparencia: 'Transparencia',
  'atencion-y-servicios': 'Atención y Servicios',
  participa: 'Participa',
  'planes-y-proyectos': 'Planes y Proyectos',
  'datos-abiertos': 'Datos abiertos',
  politicas: 'Políticas',
  otra: 'Otra',
}

export const RESERVED_PAGE_SEGMENTS: Record<PageSection, readonly string[]> = {
  institucional: [
    'directorio',
    'estructura-organica',
    'mipg',
    'mision-vision',
    'objetivos',
    'quienes-somos',
  ],
  transparencia: [
    'info-entidad',
    'normatividad',
    'contratacion',
    'planeacion',
    'tramites',
    'participa',
    'datos-abiertos',
    'grupos-interes',
    'obligacion-reporte',
    'tributaria',
  ],
  'atencion-y-servicios': [
    'canales',
    'citas',
    'portafolio',
    'preguntas-frecuentes',
    'tramites',
  ],
  participa: ['consultas-foros', 'informes', 'mecanismos', 'rendicion-de-cuentas'],
  'planes-y-proyectos': ['informes', 'planes', 'proyectos'],
  'datos-abiertos': [],
  politicas: ['accesibilidad', 'derechos-de-autor', 'privacidad', 'terminos'],
  otra: [],
}

export const PUBLIC_STATIC_ROUTES = [
  '/',
  '/noticias',
  '/buscar',
  '/eventos',
  '/galeria',
  '/normatividad',
  '/contratacion',
  '/presupuesto',
  '/pqrsd',
  '/pqrsd/consulta',
  '/mapa-del-sitio',
  '/institucional',
  '/institucional/directorio',
  '/institucional/estructura-organica',
  '/institucional/mipg',
  '/institucional/mision-vision',
  '/institucional/objetivos',
  '/institucional/quienes-somos',
  '/atencion-y-servicios',
  '/atencion-y-servicios/canales',
  '/atencion-y-servicios/citas',
  '/atencion-y-servicios/portafolio',
  '/atencion-y-servicios/preguntas-frecuentes',
  '/atencion-y-servicios/tramites',
  '/participa',
  '/participa/consultas-foros',
  '/participa/informes',
  '/participa/mecanismos',
  '/participa/rendicion-de-cuentas',
  '/planes-y-proyectos',
  '/planes-y-proyectos/informes',
  '/planes-y-proyectos/planes',
  '/planes-y-proyectos/proyectos',
  '/datos-abiertos',
  '/politicas/accesibilidad',
  '/politicas/derechos-de-autor',
  '/politicas/privacidad',
  '/politicas/terminos',
  '/transparencia',
  '/transparencia/info-entidad',
  '/transparencia/normatividad',
  '/transparencia/contratacion',
  '/transparencia/planeacion',
  '/transparencia/tramites',
  '/transparencia/participa',
  '/transparencia/datos-abiertos',
  '/transparencia/grupos-interes',
  '/transparencia/obligacion-reporte',
  '/transparencia/tributaria',
] as const

export function isReservedPageSlug(section: PageSection, slug: string): boolean {
  return RESERVED_PAGE_SEGMENTS[section].includes(slug)
}

export function isKnownPublicRoute(path: string): boolean {
  return PUBLIC_STATIC_ROUTES.includes(path as (typeof PUBLIC_STATIC_ROUTES)[number])
}
```

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `PageForm` consume `PAGE_SECTIONS` y `PAGE_SECTION_LABELS`; muestra el label oficial y envía el código nuevo.
  - Listado de páginas usa las mismas etiquetas en el filtro y la columna “Sección”.
  - `searchSectionLabel` y el panel de búsqueda consumen `SEARCH_SECTION_NAMES` actualizado.
  - El formulario de menú conserva su validación en servidor; la UI muestra el error de la API.
- **Manejo de la Matriz de Estados:**
  - `Idle`: opciones de sección y etiquetas cargadas.
  - `Loading`: botones deshabilitados.
  - `Success`: redirección al listado o guardado del menú.
  - `Error`: mensaje de colisión de ruta o enlace inválido.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo | Estrategia |
| :--- | :--- | :--- |
| **RF-01** | `packages/contracts/src/content/routes.ts` | Catálogo único de secciones, etiquetas, rutas y reservados. |
| **RF-02** | `packages/contracts/src/content/pages.ts` | `PAGE_SECTIONS` usa los valores reales. |
| **RF-03** | `pages.service.ts` | `pagePath(section, slug)` genera `/{section}/{slug}`. |
| **RF-04, RF-09** | `pages.service.ts` | Valida `isReservedPageSlug` y lanza error de conflicto claro. |
| **RF-05, RF-06, RF-10** | `menus.service.ts` | `assertLink` valida contra `isKnownPublicRoute` y `url_registry`. |
| **RF-07, RF-08** | `content-labels.ts`, `search/index.ts`, migración `0021` | Códigos y etiquetas unificados; eventos/FAQs como `atencion-y-servicios`. |
| **RF-11** | `routes.ts` / `pages.ts` | `otra` conserva `/otra/{slug}`. |
| **RF-12** | Seeds y migraciones | Nueva migración de función; DB limpia sin migración de páginas. |
| **RF-13** | `apps/web/src/app/(public)/[...slug]/page.tsx` | Se conserva la validación `page.url === path`. |

## 5. Lista de Tareas de Código (Checklist Atómico)

### Fase 1: Catálogo compartido y contratos
- [x] Crear `packages/contracts/src/content/routes.ts` con `PAGE_SECTION_DEFINITIONS`, `PAGE_SECTIONS`, `PAGE_SECTION_LABELS`, `RESERVED_PAGE_SEGMENTS`, `PUBLIC_STATIC_ROUTES`, `isReservedPageSlug` e `isKnownPublicRoute`.
- [x] Actualizar `packages/contracts/src/content/pages.ts` para consumir el catálogo.
- [x] Actualizar `packages/contracts/src/search/index.ts` con las claves `atencion-y-servicios` y `planes-y-proyectos`.
- [x] Agregar pruebas en `packages/contracts/src/content/routes.test.ts` y actualizar `content.test.ts`.

### Fase 2: API de páginas, menús y búsqueda
- [x] En `apps/api/src/modules/pages/pages.service.ts`, validar `isReservedPageSlug` en creación y actualización antes de persistir.
- [x] Agregar pruebas de URL nueva y colisiones reservadas en `pages.service.test.ts` y `pages.integration.test.ts`.
- [x] En `apps/api/src/modules/menus/menus.service.ts`, reemplazar `BASE_INTERNAL_ROUTES` por `isKnownPublicRoute` manteniendo `repository.isRegisteredUrl`.
- [x] Actualizar `menus.service.test.ts`: aceptar `/atencion-y-servicios`, `/planes-y-proyectos`, `/politicas/privacidad`, `/buscar`; rechazar `/atencion` y `/busqueda`.
- [x] Crear migración `0021_align_section_codes.sql` que recree `sync_search_documents()` con eventos y FAQs en `atencion-y-servicios`; registrar en el journal de migraciones.
- [x] Actualizar pruebas de búsqueda y catálogos que usen códigos antiguos.
- [x] Regenerar OpenAPI con `pnpm openapi:generate` y verificar `pnpm openapi:check`.

### Fase 3: Panel administrativo
- [x] En `apps/web/src/features/admin/pages/page-form.tsx`, importar etiquetas del contrato y eliminar el mapa local.
- [x] En `apps/web/src/app/(admin)/gestion/(panel)/contenido/paginas/page.tsx`, usar las etiquetas compartidas en filtro y tabla.
- [x] Actualizar `apps/web/src/features/admin/pages/page-form.test.tsx` y `apps/web/src/lib/content-labels.test.ts`.
- [x] Verificar que el panel muestre “Atención y Servicios” y “Planes y Proyectos” y genere las URLs correctas.

### Fase 4: Verificación
- [x] Ejecutar pruebas de contratos, API y web.
- [x] Ejecutar `pnpm openapi:generate && pnpm openapi:check`.
- [x] Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`.
- [x] Si hay base local disponible: `pnpm db:reset && pnpm db:seed`, crear página en `atencion-y-servicios`, agregar enlace de menú y confirmar búsqueda/facetas.
