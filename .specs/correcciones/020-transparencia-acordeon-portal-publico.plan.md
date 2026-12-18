# Plan de Implementación: 020 — Acordeón de transparencia en el portal público

**Espec de referencia:** `.specs/correcciones/020-transparencia-acordeon-portal-publico.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, lucide-react, Zod, Express 5, Vitest y Playwright.
- **Contratos:** `packages/contracts/src/mission/transparency.ts`.
  - Agregar `transparencyLandingSectionSchema` extendiendo `transparencySectionSchema` con `items: z.array(transparencyItemSchema)`.
  - Agregar `transparencyLandingItemsSchema` y `transparencyLandingItemsResponseSchema` para la respuesta pública completa.
  - Exportar el tipo `TransparencyLandingSection`.
  - Mantener `transparencyLandingSchema` y `transparencySectionSchema` sin cambios para administración y detalle.
- **Backend:**
  - `apps/api/src/modules/transparency/transparency.service.ts`: `buildSections()` ordena los ítems visibles de cada sección por fecha descendente y los incluye completos; `landing()` devuelve las secciones con `items`; `listSections()` elimina `items` para conservar el contrato administrativo resumido.
  - `apps/api/src/modules/transparency/transparency.controller.ts`: `landing` valida con `transparencyLandingItemsResponseSchema`.
  - `apps/api/src/modules/openapi/registry.ts`: actualizar la respuesta de `GET /api/v1/transparency` al nuevo esquema y regenerar el snapshot.
- **Frontend:**
  - `apps/web/src/lib/api/content.ts`: `getTransparency()` consume `transparencyLandingItemsResponseSchema` y retorna secciones con ítems.
  - Nuevo `apps/web/src/features/transparency/transparency-accordion.tsx` (Client Component): acordeón controlado con `useState<string | null>(null)`.
  - `apps/web/src/app/(public)/transparencia/page.tsx`: reemplazar la lista de tarjetas por `TransparencyAccordion`.
- **Pruebas:**
  - `apps/api/src/modules/transparency/transparency.service.test.ts`.
  - `apps/api/src/modules/t36.integration.test.ts`.
  - `apps/web/src/features/transparency/transparency-accordion.test.tsx`.
  - `e2e/public.spec.ts`.

## 2. Contratos de Datos y Esquemas

```typescript
export const transparencyLandingSectionSchema = transparencySectionSchema.extend({
  items: z.array(transparencyItemSchema),
})

export const transparencyLandingItemsSchema = z.object({
  sections: z.array(transparencyLandingSectionSchema),
})

export const transparencyLandingItemsResponseSchema = createItemEnvelopeSchema(
  transparencyLandingItemsSchema,
)

export type TransparencyLandingSection = z.infer<typeof transparencyLandingSectionSchema>
```

Reglas del servicio:
- Orden de ítems por `contentPublishedAt ?? createdAt` descendente.
- Filtro de visibilidad existente (`isVisible`): excluye contenido programado a futuro y documentos eliminados o con medio no público.
- `recentItems` se conserva como los primeros tres ítems de la sección.
- `listSections()` retorna `{ ...section, items: undefined }` sin `items` mediante desestructuración.
- Sin cambios en repositorio, base de datos ni migraciones.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía:**
  - `TransparencyPage` (Server Component)
    - `Breadcrumbs`
    - `PageHeader`
    - `TransparencyAccordion` (Client Component, recibe `sections`)
      - Encabezado `h2` con `<button type="button" aria-expanded aria-controls>`
      - Panel con `id`, `role="region"`, `aria-labelledby`, atributo `hidden`
      - Descripción, conteo, estado no aplica/vacío, lista de ítems y enlace “Ver sección”
- **Estado del acordeón:**
  - `openId` inicia en `null`.
  - `toggle(id)`: `setOpenId((current) => (current === id ? null : id))`.
  - Un solo panel puede estar abierto; al abrir otro se cierra el anterior; al pulsar el abierto se cierra.
- **Accesibilidad:**
  - `useId()` para generar ids únicos de controles y paneles.
  - Botones nativos con foco visible `focus-visible:focus-ring`, compatibles con Enter y Espacio.
  - Icono `ChevronDown` decorativo con `aria-hidden`.
  - Contenido contraído con `hidden` para excluirlo del árbol accesible y del orden de tabulación.
- **Estilos:**
  - Contenedor único tipo acordeón con divisores `border-border`; sin `grid`, sin `article` con sombra/tarjeta ni `rounded-lg` por elemento.
  - Reutilizar tokens tipográficos y de color existentes (`font-heading`, `font-body`, `text-link`, `text-muted`, `bg-surface`).
- **Contenido por estado:**
  - `notApplicable`: título “No aplica” y `justification`.
  - Sin ítems: mensaje “Esta sección aún no tiene ítems publicados”.
  - Con ítems: lista que muestra tipo, fecha, enlace al título y resumen opcional, igual que el detalle actual.
  - Enlace “Ver sección” a `/transparencia/${section.code}` dentro del panel.
  - Sin estados de carga en expansión.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | `transparency/page.tsx`, `transparency-accordion.tsx` | Render de secciones ordenadas por posición como acordeón, sin grid de tarjetas. |
| **RF-03, RF-04** | `transparency-accordion.tsx` | Estado `openId` con `toggle` exclusivo y cierre de la sección abierta. |
| **RF-05, RF-07, RF-15** | `transparency.service.ts`, `transparency-accordion.tsx` | Servicio entrega todos los ítems visibles ordenados; componente lista enlaces, fechas y descripción. |
| **RF-06** | `transparency-accordion.tsx` | Enlace “Ver sección” dentro del panel expandido. |
| **RF-08, RF-09** | `transparency-accordion.tsx` | Mensajes de sección vacía y bloque “No aplica” con justificación. |
| **RF-10, RF-11, RF-12** | `transparency-accordion.tsx` | Botones con ARIA, paneles ocultos con `hidden` y foco visible. |
| **RF-13** | `transparency/page.tsx`, `getTransparency` | Se conserva el `EmptyState` de error actual. |
| **RF-14** | `transparency.service.ts` | Se mantiene el filtro `isVisible` al construir los ítems de la landing. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contratos**
  - [x] Agregar `transparencyLandingSectionSchema`, `transparencyLandingItemsSchema`, `transparencyLandingItemsResponseSchema` y el tipo `TransparencyLandingSection`.
- [x] **Fase 2: API y OpenAPI**
  - [x] Actualizar `buildSections()`, `landing()` y `listSections()` en `transparency.service.ts`.
  - [x] Actualizar el controlador público para validar la landing con ítems.
  - [x] Actualizar `openapi/registry.ts` y regenerar `openapi.snapshot.json`.
- [x] **Fase 3: Cliente y componente**
  - [x] Actualizar `getTransparency()` en `apps/web/src/lib/api/content.ts`.
  - [x] Crear `TransparencyAccordion` con estado exclusivo, atributos ARIA y render de estados vacío/no aplica/ítems.
  - [x] Integrar el acordeón en `apps/web/src/app/(public)/transparencia/page.tsx` y eliminar las tarjetas.
- [x] **Fase 4: Pruebas**
  - [x] Actualizar `transparency.service.test.ts` para ítems completos en landing y resumen en `listSections`.
  - [x] Ampliar `t36.integration.test.ts` para verificar todos los ítems públicos ordenados y la exclusión de contenido no visible.
  - [x] Crear `transparency-accordion.test.tsx` con estado inicial, exclusividad, cierre, enlaces, vacío, no aplica y accesibilidad ARIA.
  - [x] Añadir prueba e2e de interacción del acordeón en `/transparencia` y verificar `@a11y`.
- [x] **Fase 5: Verificación**
  - [x] Ejecutar `pnpm openapi:generate`, `pnpm openapi:check`, lint, typecheck, pruebas unitarias y de integración.
  - [x] Ejecutar build de web y API; validar criterios de aceptación.
