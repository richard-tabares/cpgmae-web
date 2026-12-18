# Plan de Implementación: 015 — Calendario de actividades con actividades pasadas

**Espec de referencia:** `.specs/correcciones/015-calendario-actividades-pasadas.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React y Tailwind CSS; datos mediante `getEvents` existente y contratos compartidos.
- **Sin cambios en backend:** `GET /events` ya soporta `period=upcoming`, `period=past` y `status=ongoing`.
- **Cliente de contenido:** `apps/web/src/lib/api/content.ts`
  - Añadir `getAllEvents(period)` que recorre las páginas con `pageSize=100` hasta recolectar todos los elementos.
  - Mantener `getEvents` sin cambios.
- **Componentes de presentación:** `apps/web/src/features/events/event-list.tsx`
  - `EventList` renderiza una lista semántica de actividades con fecha, ubicación, enlace y etiqueta de estado.
  - `EventCalendarSections` renderiza “Próximas” y “Actividades pasadas”, aplica estado vacío genérico y evita mostrar subsecciones vacías cuando la otra tiene datos.
- **Portada:** `apps/web/src/app/(public)/page.tsx`
  - Sustituir la consulta de eventos por dos consultas independientes con `Promise.allSettled`: próximas (`period=upcoming`, `pageSize=4`) y todas las pasadas (`getAllEvents('past')`).
  - Añadir enlace “Ver todas” a `/eventos` en el encabezado de la sección.
- **Nueva página:** `apps/web/src/app/(public)/eventos/page.tsx`
  - `metadata` con título “Agenda de actividades” y ruta `/eventos`.
  - `Breadcrumbs` Inicio → Agenda.
  - `PageHeader` “Agenda de actividades”.
  - Dos subsecciones paginadas independientemente con `searchParams` (`proximasPage`, `pasadasPage`), `pageSize=20`.
- **Sitemap:** `apps/web/src/app/sitemap.ts` añade `/eventos` a `staticRoutes`.

## 2. Contratos de Datos y Esquemas

No se crean contratos ni esquemas nuevos. Se reutilizan:

- `publicEventListQuerySchema` de `packages/contracts/src/content/events.ts` con `period: 'upcoming' | 'past'`, `page` y `pageSize`.
- `eventSchema` y `eventStatusSchema` para `upcoming`, `ongoing` y `past`.
- `MAX_PAGE_SIZE = 100` de `packages/contracts/src/common/pagination.ts` para la recolección completa de eventos pasados.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de la portada:**
  - `HomePage`
    - `EventsBlock`
      - Encabezado “Calendario de actividades” + enlace “Ver todas”
      - `EventCalendarSections`
        - `EventList` “Próximas” (con etiqueta “En curso” cuando `status === 'ongoing'`)
        - `EventList` “Actividades pasadas” (con etiqueta “Finalizada”)
        - `EmptyState` “No hay actividades registradas” si ambas listas están vacías
- **Jerarquía de `/eventos`:**
  - `EventsPage`
    - `Breadcrumbs`
    - `PageHeader`
    - `EventCalendarSections`
    - Navegación de paginación por subsección cuando `totalPages > 1`
- **Manejo de la Matriz de Estados:**
  - `Idle`: renderizado en servidor de ambas subsecciones.
  - `Loading`: sin cambios.
  - `Success`: subsecciones con actividades y etiquetas de estado.
  - `Empty`: “No hay actividades registradas” solo si no existen actividades en ninguna subsección.
  - `Error`: cada consulta se resuelve con `Promise.allSettled` o `.catch`; una falla no oculta la otra y ambas fallidas equivalen a listas vacías.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | `event-list.tsx`, `(public)/page.tsx` | Subsecciones con consultas `upcoming` y `past`. |
| **RF-03, RF-04** | `(public)/page.tsx`, `getAllEvents` | `pageSize: 4` para próximas y recorrido paginado completo para pasadas. |
| **RF-05, RF-06** | `event-list.tsx` | Etiqueta según `event.status` (`ongoing` → “En curso”, `past` → “Finalizada”). |
| **RF-07** | `event-list.tsx` | `<time>`, enlace al `event.url` y `event.location` condicional. |
| **RF-08, RF-14** | `(public)/page.tsx` | Enlace “Ver todas” con `href="/eventos"`. |
| **RF-09, RF-10, RF-11** | `(public)/eventos/page.tsx` | Página nueva reutilizando `EventCalendarSections` y paginación por subsección. |
| **RF-12** | Rutas existentes | No modificar `atencion-y-servicios/citas` ni `eventos/[slug]`. |
| **RF-13** | Componentes y páginas | Encabezados `h2`/`h3`, listas semánticas, enlaces descriptivos y foco existente. |
| **RF-15** | `(public)/eventos/page.tsx` | Carga en servidor de próximas y pasadas en paralelo. |
| **RF-16** | `EventCalendarSections` | Renderizar solo subsecciones con elementos cuando la otra esté vacía. |
| **RF-17** | `event-list.tsx` | `status === 'ongoing'` se mantiene en próximas con etiqueta. |
| **RF-18, RF-19, RF-20** | `EventCalendarSections`, `page.tsx` | Estado vacío genérico y consultas independientes tolerantes a fallos. |
| **RF-21** | `(public)/eventos/page.tsx` | Controles anterior/siguiente con parámetros de página por subsección. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Datos y componentes compartidos**
  - [x] Añadir `getAllEvents` en `apps/web/src/lib/api/content.ts` con recorrido de páginas y tope de seguridad.
  - [x] Crear `apps/web/src/features/events/event-list.tsx` con `EventList` y `EventCalendarSections`.
  - [x] Implementar etiquetas “En curso” y “Finalizada” y el estado vacío “No hay actividades registradas”.

- [x] **Fase 2: Portada**
  - [x] Actualizar `EventsBlock` y las consultas de `apps/web/src/app/(public)/page.tsx`.
  - [x] Añadir el enlace “Ver todas” a `/eventos`.
  - [x] Mantener el máximo de 4 próximas y cargar todas las pasadas.

- [x] **Fase 3: Página `/eventos`**
  - [x] Crear `apps/web/src/app/(public)/eventos/page.tsx` con metadata, breadcrumbs y encabezado.
  - [x] Consultar próximas y pasadas con paginación de 20 por subsección.
  - [x] Añadir `/eventos` a `staticRoutes` en `apps/web/src/app/sitemap.ts`.

- [x] **Fase 4: Pruebas y verificación**
  - [x] Crear pruebas de componente para `EventList`/`EventCalendarSections`: etiquetas, orden, estado vacío y subsecciones parciales.
  - [x] Añadir prueba de disponibilidad de `/eventos` en `e2e/public.spec.ts` o prueba existente aplicable.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `pnpm --filter @cpgmae/web typecheck`, `pnpm --filter @cpgmae/web test` y build.
  - [x] Validar todos los RF y criterios de aceptación de la spec.
