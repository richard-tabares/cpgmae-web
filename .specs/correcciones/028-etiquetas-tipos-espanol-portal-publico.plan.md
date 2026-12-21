# Plan de Implementación: 028 — Etiquetas en español en listados y resultados del portal público

**Espec de referencia:** `.specs/correcciones/028-etiquetas-tipos-espanol-portal-publico.spec.md`

## 1. Arquitectura Técnica y Stack

- **Catálogo de etiquetas:** `apps/web/src/lib/content-labels.ts`
  - Mapas tipados con los tipos de los contratos compartidos.
  - Helper `labelFor` con respaldo al valor original.
  - Mapa de secciones que extiende `SEARCH_SECTION_NAMES` con las secciones de Transparencia faltantes.
- **Componentes / Vistas afectadas:**
  - `apps/web/src/features/search/search-panel.tsx`
  - `apps/web/src/app/(public)/buscar/page.tsx`
  - `apps/web/src/app/(public)/page.tsx`
  - `apps/web/src/app/(public)/normatividad/page.tsx`
  - `apps/web/src/app/(public)/normatividad/[slug]/page.tsx`
  - `apps/web/src/app/(public)/contratacion/page.tsx`
  - `apps/web/src/app/(public)/contratacion/[slug]/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/planes/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/planes/[slug]/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/proyectos/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/proyectos/[slug]/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/informes/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/informes/[slug]/page.tsx`
  - `apps/web/src/app/(public)/eventos/[slug]/page.tsx`
  - `apps/web/src/features/events/event-list.tsx`
- **Pruebas:** `apps/web/src/lib/content-labels.test.ts`, `apps/web/src/features/search/search-panel.test.tsx`.
- **Sin cambios:** API, `packages/contracts`, base de datos, panel administrativo.

## 2. Contratos de Datos y Esquemas

No se modifican contratos Zod. El catálogo usa los tipos ya exportados:

```typescript
import type { EventStatus } from '@cpgmae/contracts/content'
import type {
  ContractStatus,
  ContractType,
  NormType,
  NormValidityStatus,
  PlanType,
  ProjectStatus,
  ReportType,
} from '@cpgmae/contracts/mission'
import {
  SEARCH_CONTENT_TYPES,
  SEARCH_SECTION_NAMES,
  type SearchContentType,
} from '@cpgmae/contracts/search'

export const SEARCH_TYPE_LABELS: Record<SearchContentType, string> = {
  page: 'Página',
  news: 'Noticia',
  event: 'Evento',
  norm: 'Norma',
  norm_comment: 'Comentario de norma',
  contract: 'Contrato',
  project: 'Proyecto',
  plan: 'Plan',
  report: 'Informe',
  dataset: 'Conjunto de datos',
  faq: 'Pregunta frecuente',
  gallery: 'Galería',
  budget: 'Presupuesto',
}

export const SEARCH_SECTION_LABELS: Record<string, string> = {
  ...SEARCH_SECTION_NAMES,
  'info-entidad': 'Información de la entidad',
  tramites: 'Trámites',
  'grupos-interes': 'Información específica para grupos de interés',
  'obligacion-reporte':
    'Obligación de reporte de información específica por parte de la entidad',
  tributaria: 'Información tributaria en entidades territoriales locales',
}

export const NORM_TYPE_LABELS: Record<NormType, string> = {
  ley: 'Ley',
  decreto: 'Decreto',
  resolucion: 'Resolución',
  acuerdo: 'Acuerdo',
  circular: 'Circular',
  ordenanza: 'Ordenanza',
  otro: 'Otro',
}

export const NORM_VALIDITY_LABELS: Record<NormValidityStatus, string> = {
  vigente: 'Vigente',
  derogada: 'Derogada',
  modificada: 'Modificada',
  compilada: 'Compilada',
}

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  contrato: 'Contrato',
  convenio: 'Convenio',
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  celebrado: 'Celebrado',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  liquidado: 'Liquidado',
  otro: 'Otro',
}

export const PLAN_TYPE_LABELS: Record<PlanType, string> = {
  plan_accion: 'Plan de acción',
  plan_desarrollo: 'Plan de desarrollo',
  plan_anticorrupcion: 'Plan anticorrupción',
  otro: 'Otro',
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  formulacion: 'Formulación',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  suspendido: 'Suspendido',
  otro: 'Otro',
}

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  informe_gestion: 'Informe de gestión',
  rendicion_cuentas: 'Rendición de cuentas',
  informe_anual: 'Informe anual',
  otro: 'Otro',
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  upcoming: 'Próximo',
  ongoing: 'En curso',
  past: 'Finalizada',
}

export function labelFor(labels: Record<string, string>, value: string): string {
  return labels[value] ?? value
}
```

- `SEARCH_CONTENT_TYPES` puede usarse en pruebas para verificar cobertura completa del mapa de tipos.

## 3. Estrategia de Componentes y UI (React)

- **Buscador (`search-panel.tsx`):**
  - Importar `SEARCH_TYPE_LABELS`, `SEARCH_SECTION_LABELS`, `labelFor`.
  - Eliminar el `TYPE_LABELS`, `typeLabel` y `sectionLabel` locales.
  - En `typeOptions` usar `labelFor(SEARCH_TYPE_LABELS, facet.value)`.
  - En `sectionOptions` usar `labelFor(SEARCH_SECTION_LABELS, facet.code)`.
  - En `SearchResults` reemplazar `{item.type}` por `{labelFor(SEARCH_TYPE_LABELS, item.type)}` y usar la etiqueta de sección a partir de `item.section?.code`.
- **Página `/buscar`:**
  - Importar el catálogo.
  - Opciones del filtro Tipo: `{labelFor(SEARCH_TYPE_LABELS, facet.value)} ({facet.count})`.
  - Metadatos del resultado: tipo con etiqueta, sección con etiqueta y fecha.
  - La opción de sección del filtro debe usar `labelFor(SEARCH_SECTION_LABELS, facet.code)` para corregir `info-entidad`.
- **Listados y detalles:**
  - En cada vista reemplazar el render del código por `labelFor(MAPA, codigo)`.
  - En páginas que construyen un `description` con plantilla, sustituir el código por la etiqueta.
  - En `event-list.tsx` reutilizar `EVENT_STATUS_LABELS` manteniendo el badge nulo para `upcoming` (solo `ongoing` y `past` muestran badge en listados, comportamiento actual) y la variante visual existente.
- **Manejo de la matriz de estados:**
  - No se agregan estados nuevos; se conservan carga, vacío y error actuales.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01** (Ubicuo) | `content-labels.ts` y vistas públicas | Catálogo tipado + `labelFor` con fallback. |
| **RF-02** (Ubicuo) | `search-panel.tsx`, `buscar/page.tsx` | Etiquetas de sección con `SEARCH_SECTION_LABELS`. |
| **RF-03** (Ubicuo) | `search-panel.tsx`, `buscar/page.tsx` | Etiquetas en `typeOptions` y opciones del select. |
| **RF-04** (Ubicuo) | `content-labels.ts` | Un único mapa por dominio reutilizado en todas las vistas. |
| **RF-05** (Ubicuo) | Todas las vistas | Solo se transforma el texto mostrado; no cambian payloads ni URLs. |
| **RF-06** (Ubicuo) | Sin cambios en `(admin)` | No se modifican archivos del panel. |
| **RF-07** (Evento) | `search-panel.tsx`, `buscar/page.tsx` | Render de `item.type` y `item.section` con etiquetas. |
| **RF-08** (Evento) | `search-panel.tsx`, `buscar/page.tsx` | Render de facetas de tipo con etiquetas. |
| **RF-09** (Evento) | Páginas públicas de listados y detalles | Render de tipos/estados con `labelFor`. |
| **RF-10** (Error) | `labelFor` | Retorna `value` cuando no existe en el mapa. |
| **RF-11** (Error) | Vistas existentes | Se conserva el manejo de error actual. |
| **RF-12** (Condicional) | Vistas no afectadas | No se modifican. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [ ] **Fase 1: Catálogo de etiquetas**
  - [ ] Crear `apps/web/src/lib/content-labels.ts` con los mapas y el helper `labelFor`.
  - [ ] Crear `apps/web/src/lib/content-labels.test.ts` verificando todas las etiquetas y el fallback para valores desconocidos.

- [ ] **Fase 2: Buscador**
  - [ ] Actualizar `apps/web/src/features/search/search-panel.tsx` para usar el catálogo en resultados, filtro Tipo y sección.
  - [ ] Actualizar `apps/web/src/app/(public)/buscar/page.tsx` para usar etiquetas en facetas, resultados y sección.
  - [ ] Ampliar `apps/web/src/features/search/search-panel.test.tsx` con assertions de etiquetas en español (`Noticia`, `Página`, sección legible) y ausencia de códigos (`news`, `page`, `info-entidad`).

- [ ] **Fase 3: Inicio y normatividad**
  - [ ] Actualizar `apps/web/src/app/(public)/page.tsx` para estados de proyecto y contrato.
  - [ ] Actualizar `apps/web/src/app/(public)/normatividad/page.tsx` para tipo y vigencia.
  - [ ] Actualizar `apps/web/src/app/(public)/normatividad/[slug]/page.tsx` para tipo y vigencia.

- [ ] **Fase 4: Contratación y planeación**
  - [ ] Actualizar `apps/web/src/app/(public)/contratacion/page.tsx` y `[slug]/page.tsx` para tipo y estado de contratación.
  - [ ] Actualizar `apps/web/src/app/(public)/planes-y-proyectos/planes/page.tsx` y `[slug]/page.tsx` para tipo de plan.
  - [ ] Actualizar `apps/web/src/app/(public)/planes-y-proyectos/proyectos/page.tsx` y `[slug]/page.tsx` para estado de proyecto.
  - [ ] Actualizar `apps/web/src/app/(public)/planes-y-proyectos/informes/page.tsx` y `[slug]/page.tsx` para tipo de informe.

- [ ] **Fase 5: Eventos y verificación**
  - [ ] Actualizar `apps/web/src/app/(public)/eventos/[slug]/page.tsx` y `apps/web/src/features/events/event-list.tsx` para usar las etiquetas de estado de evento.
  - [ ] Ejecutar `pnpm --filter @cpgmae/web test`, `pnpm --filter @cpgmae/web typecheck`, `pnpm --filter @cpgmae/web lint` y `pnpm --filter @cpgmae/web build`.
  - [ ] Actualizar `TASK-CORRECIONES.md` moviendo la corrección a finalizadas.
