# Plan de Implementación: 027 — Agrupación por año en Planes y Proyectos

**Espec de referencia:** `.specs/correcciones/027-agrupar-por-ano-planes-y-proyectos.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** PostgreSQL + Drizzle ORM, Express 5, Zod, Next.js App Router, React, Tailwind CSS, Vitest y Playwright.
- **Base de datos:**
  - `apps/api/src/db/schema/mission/{plans,projects,reports}.ts`.
  - Nueva migración `apps/api/src/db/migrations/0020_planning_year.sql` y actualización de `meta/_journal.json`.
- **Contratos:**
  - `packages/contracts/src/mission/{plans,projects,reports}.ts`.
- **Backend:**
  - `apps/api/src/modules/{plans,projects,reports}/*.{repository,service}.ts`.
  - `apps/api/src/db/seed/fixtures/mission.ts`.
  - `apps/api/src/modules/openapi/registry.ts` y snapshot.
- **Frontend admin:**
  - `apps/web/src/features/admin/{plans,projects,reports}/*-form.tsx`.
  - `apps/web/src/app/(admin)/gestion/(panel)/planeacion/{planes,proyectos,informes}/page.tsx` y páginas `[id]`.
- **Frontend público:**
  - `apps/web/src/lib/grouping.ts` y `apps/web/src/lib/grouping.test.ts`.
  - `apps/web/src/components/content/year-group.tsx`.
  - `apps/web/src/app/(public)/planes-y-proyectos/{planes,informes,proyectos}/page.tsx`.
  - `apps/web/src/app/(public)/presupuesto/page.tsx`.
  - Páginas de detalle `[slug]` de planes, informes y proyectos.
  - `apps/web/src/lib/api/content.ts`.

## 2. Contratos de Datos y Esquemas

### Contratos Zod

- `planSchema`, `projectSchema` y `reportSchema` añaden:
  ```typescript
  year: z.number().int().min(1900).max(2100),
  ```
- `createPlanSchema`, `createProjectSchema` y `createReportSchema` añaden:
  ```typescript
  year: z.number().int().min(1900).max(2100),
  ```
- `updatePlanSchema`, `updateProjectSchema` y `updateReportSchema` añaden:
  ```typescript
  year: z.number().int().min(1900).max(2100).optional(),
  ```
- Los query schemas no cambian de forma; su parámetro `year` se mantiene opcional.

### Esquema Drizzle

- Agregar a `plans`, `projects` y `reports`:
  - `year: integer('year').notNull()`.
  - Check `year between 1900 and 2100`.
  - Índice por `year`.

### Migración `0020`

1. Agregar columna `year integer` nullable a `plans`, `projects` y `reports`.
2. Backfill:
   - `plans`: usar primer año de `period`, luego `validity_start`, `validity_end`, `created_at`.
   - `reports`: usar primer año de `period`, luego `publication_date`, `created_at`.
   - `projects`: usar `start_date`, luego `end_date`, `created_at`.
   - Convertir el resultado a entero dentro del rango 1900–2100.
3. Establecer `NOT NULL`, crear checks e índices.
4. Registrar la migración en `_journal.json` con `when` posterior a `0018`.

## 3. API — Repositorios, Servicios y OpenAPI

### Repositorios

- `plans.repository.ts`:
  - Filtro `year`: `eq(schema.plans.year, filters.year)`.
  - Orden: `desc(schema.plans.year)`, luego `desc(validityStart)`, `desc(createdAt)`.
- `projects.repository.ts`:
  - Filtro `year`: `eq(schema.projects.year, filters.year)`.
  - Orden: `desc(schema.projects.year)`, luego `desc(startDate)`, `desc(createdAt)`.
- `reports.repository.ts`:
  - Filtro `year`: `eq(schema.reports.year, filters.year)`.
  - Orden: `desc(schema.reports.year)`, luego `desc(publicationDate)`, `desc(createdAt)`.
- Eliminar imports de rangos de fechas que queden sin uso.

### Servicios

- `toPlan`, `toProject`, `toReport` incluyen `year`.
- `create` persiste `input.year`.
- `update` actualiza `year` cuando está presente.
- Los listados admin y públicos continúan pasando `year` de la query.

### Fixtures y OpenAPI

- Agregar `year: 2026` a `PLAN_FIXTURES`, `PROJECT_FIXTURES` y `REPORT_FIXTURES`.
- Actualizar pruebas de integración que crean planes, informes y proyectos.
- Regenerar snapshot OpenAPI (`pnpm openapi:generate`) tras actualizar contratos.

## 4. Panel Administrativo

### Formularios

- `plan-form.tsx`, `project-form.tsx` y `report-form.tsx`:
  - Estado `year` inicializado con el año actual al crear o `item.year` al editar.
  - `TextField` numérico con etiqueta “Año”, obligatorio.
  - Incluir `year` en payload de creación y edición; convertir a número.
  - Los schemas de contrato validan obligatoriedad y rango.

### Listados y detalles

- Páginas admin de planes, proyectos e informes:
  - Agregar columna “Año”.
  - Mantener filtro “Año” existente (ya envía `year` a la API).
- Páginas `[id]`:
  - Incluir `year` en la descripción/encabezado del registro.

## 5. Portal Público

### Helpers reutilizables

- `apps/web/src/lib/grouping.ts`:
  ```typescript
  export type YearGroup<T> = { year: number; items: T[] }
  export function groupByYear<T>(items: T[], getYear: (item: T) => number): YearGroup<T>[]
  ```
  Ordena años descendentes y conserva el orden interno original.
- `apps/web/src/components/content/year-group.tsx`:
  - Renderiza `<section aria-labelledby="year-{year}">`, `<h2 id="year-{year}">` y contenido.
  - Acepta `headingLevel` o recibe el render de elementos.

### Contenido API

- En `apps/web/src/lib/api/content.ts`, agregar helper paginado para obtener todos los elementos de un listado (patrón `getAllEvents`).
- Agregar `getAllPlans`, `getAllBudgets`, `getAllReports`, `getAllProjects` o un helper genérico con tope de páginas.

### Páginas

- `planes/page.tsx`:
  - Obtener todos los planes; agrupar con `groupByYear(plans, (plan) => plan.year)`.
  - Encabezado de año `h2`; título del plan `h3`.
- `presupuesto/page.tsx`:
  - Agrupar con `groupByYear(budgets, (budget) => budget.year)`.
  - Mantener enlaces a `budget.url`.
- `informes/page.tsx`:
  - Agrupar con `groupByYear(reports, (report) => report.year)`.
  - Título del informe `h3`.
- `proyectos/page.tsx`:
  - Agrupar con `groupByYear(projects, (project) => project.year)`.
  - Título del proyecto `h3`.
- Páginas de detalle `[slug]`:
  - Mostrar `Año: {year}` en los metadatos.
- `/datos-abiertos` no se modifica.

## 6. Seeds, Pruebas y Verificación

### Pruebas

- Contratos (`packages/contracts/src/mission/mission.test.ts`):
  - Año obligatorio en creación de plan, proyecto e informe.
  - Año fuera de rango rechazado.
  - `year` opcional en actualización.
- API:
  - `plans.service.test.ts`, `projects.service.test.ts`, `reports.service.test.ts`: fixtures y asserts con `year`.
  - `t37.integration.test.ts`: creación con `year` y filtro exacto por año.
  - `schema.integration.test.ts`: validar columnas/check si aplica.
- Web:
  - `grouping.test.ts`: agrupación descendente, preservación de orden y años únicos.
  - `plan-form.test.tsx`, `project-form.test.tsx`, `report-form.test.tsx`: completar Año y verificar payload.
  - `plan-row-actions.test.tsx`: agregar `year` al fixture.
- E2E / accesibilidad:
  - Actualizar `e2e/public.spec.ts` o pruebas afectadas para verificar encabezados de año en las páginas agrupadas si los fixtures lo permiten.

### Verificación

- `pnpm openapi:generate`
- `pnpm openapi:check`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:integration`
- `pnpm build`
- `pnpm test:e2e` / `pnpm test:a11y` según disponibilidad del entorno y base de datos.

## 7. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02, RF-03** | Contratos, migración `0020`, esquema Drizzle, servicios | Columna `year` obligatoria, check de rango y exposición en contratos/respuestas. |
| **RF-04** | Repositorios de planes, proyectos e informes | Filtro `eq(year)` en `listCondition`. |
| **RF-05, RF-06, RF-08** | `grouping.ts`, `year-group.tsx`, páginas públicas | Agrupación por `year` descendente conservando orden interno. |
| **RF-07** | Página `/datos-abiertos` | Sin cambios. |
| **RF-09, RF-10** | Servicios y formularios admin | Persistencia de `year` en creación/edición y validación con Zod. |
| **RF-11, RF-12, RF-13** | Páginas públicas | Secciones por año y estados vacíos existentes. |
| **RF-14, RF-15** | Contratos Zod y DB check | Rechazo de año ausente o fuera de rango. |
| **RF-16** | Páginas públicas | Se conserva `.catch(() => null)` y estado vacío. |
| **RF-17** | Migración `0020` | Backfill con `COALESCE` y `created_at` como último recurso. |

## 8. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contratos y base de datos**
  - [x] Agregar `year` a schemas de plan, proyecto e informe.
  - [x] Actualizar schema Drizzle de planes, proyectos e informes.
  - [x] Crear migración `0020` con backfill, checks e índices; actualizar journal.
  - [x] Actualizar fixtures de misión.
- [x] **Fase 2: API**
  - [x] Actualizar repositorios con persistencia, filtro y orden por `year`.
  - [x] Actualizar servicios (`to*`, `create`, `update`).
  - [x] Regenerar OpenAPI y actualizar pruebas de contratos/API/integración.
- [x] **Fase 3: Admin Web**
  - [x] Agregar campo Año a `PlanForm`, `ProjectForm` y `ReportForm`.
  - [x] Mostrar Año en listados y detalles admin.
- [x] **Fase 4: Portal Público**
  - [x] Crear `grouping.ts`, `year-group.tsx` y sus pruebas.
  - [x] Agregar carga paginada completa en `lib/api/content.ts`.
  - [x] Agrupar páginas de planes, presupuesto, informes y proyectos.
  - [x] Mostrar año en páginas de detalle públicas.
- [x] **Fase 5: Pruebas y verificación**
  - [x] Actualizar/agregar pruebas unitarias, integración y e2e.
  - [x] Ejecutar OpenAPI, lint, typecheck, tests unitarios y build.
  - [x] Ejecutar integración de planeación (`t37`) en PostgreSQL local.
  - [ ] Ejecutar e2e (no ejecutado).
  - [x] Verificar criterios de aceptación de la spec.
