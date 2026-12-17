# Plan de Implementación: 007 — Presupuestos con archivo adjunto y sin gestión de rubros

**Espec de referencia:** `.specs/correcciones/007-presupuestos-archivo-sin-rubros.spec.md`

## 1. Arquitectura Técnica y Stack

- **Contratos:** `packages/contracts/src/mission/budgets.ts` (agregar `mediaId`).
- **Base de datos:** `apps/api/src/db/schema/mission/budgets.ts` (columna `media_id` con FK a `media`) y migración generada.
- **API:** `apps/api/src/modules/budgets/budgets.service.ts`, `budgets.repository.ts` (si aplica), `apps/api/src/container.ts` y `apps/api/src/db/seed/fixtures/mission.ts`.
- **Web admin:** `budget-form.tsx`, `budget-row-actions.tsx`, `planeacion/presupuestos/page.tsx`, `planeacion/presupuestos/[id]/page.tsx`; se elimina `budget-items-manager.tsx` y su prueba.
- **Portal público:** `apps/web/src/app/(public)/presupuesto/[year]/page.tsx`.
- **OpenAPI:** regenerar snapshot con `pnpm --filter @cpgmae/api openapi:generate`.
- **Componentes reutilizados:** `FileField`, `uploadAdminMedia`, `mediaUrl`.

## 2. Contratos de Datos y Esquemas

```ts
// packages/contracts/src/mission/budgets.ts
budgetSchema: {
  // ...campos actuales
  mediaId: uuidSchema.nullable(),
}
createBudgetSchema: { mediaId: uuidSchema.nullable().optional() }
updateBudgetSchema: { mediaId: uuidSchema.nullable().optional() }
```

```ts
// apps/api/src/db/schema/mission/budgets.ts
mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
```

- La API mantiene `approvedTotal`, `executedTotal`, `items` y endpoints de rubros sin cambios para compatibilidad.
- El formulario exige archivo; la API acepta `mediaId` opcional como en planes, proyectos e informes.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `BudgetForm` replica el patrón de `PlanForm`: estado `mediaId`, `file`, `uploadAdminMedia`, `FileField`, mensaje de error y botón "Quitar documento".
  - `BudgetItemsManager` deja de importarse en la página de edición y se elimina junto con su prueba.
  - El listado admin retira columnas Aprobado/Ejecutado; la edición retira la sección de rubros.
  - El detalle público importa `mediaUrl` y muestra "Descargar presupuesto" si `budget.mediaId !== null`; retira totales y tabla de rubros.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: año, notas y archivo.
  - `Error de validación`: "Adjunta el documento del presupuesto." cuando falta archivo.
  - `Cargando`: `disabled={loading}` en `FileField` y botones.
  - `Éxito`: toast, redirección al detalle en creación y `router.refresh()` en edición.
  - `Error API`: `getFieldErrors` / `getFormError` / `toUserMessage` existentes.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-04** | `budget-form.tsx` | Validar `file === null && mediaId === null` y mostrar "Adjunta el documento del presupuesto.". |
| **RF-02** | `budget-form.tsx` | `ACCEPT = '.pdf,.docx,.xlsx'` y `FileField` con descripción de 20 MB. |
| **RF-03**, **RF-12** | `budgets.service.ts` | `assertMedia` con `mediaService.findById` y `kind === 'document'`; `setVisibility` público. |
| **RF-05**, **RF-06** | `budget-form.tsx` | `uploadAdminMedia(file)` y envío de `mediaId` en `POST`/`PATCH`. |
| **RF-07** | `budget-form.tsx` | Al quitar documento `setMediaId(null)` y validar archivo al guardar. |
| **RF-08**, **RF-11** | `presupuesto/[year]/page.tsx` | Enlace condicional a `mediaUrl(budget.mediaId)`; sin tabla ni totales. |
| **RF-09** | `budget-form.tsx` | Texto de documento asociado y botón "Quitar documento". |
| **RF-10** | `presupuestos/[id]/page.tsx` | Retirar `BudgetItemsManager` y sección de rubros. |
| **RF-13** | `budget-form.tsx` | Conservar bloque `try/catch` y estado del formulario. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contratos**
  - [x] Agregar `mediaId` a `budgetSchema`, `createBudgetSchema` y `updateBudgetSchema`.
  - [x] Actualizar `packages/contracts/src/mission/mission.test.ts` para validar `mediaId`.

- [x] **Fase 2: Base de datos y API**
  - [x] Agregar columna `mediaId` y FK a `media` en `schema/mission/budgets.ts`.
  - [x] Generar migración con `pnpm --filter @cpgmae/api db:generate` y revisar SQL resultante.
  - [x] Inyectar `mediaService` en `createBudgetsService` y en `container.ts`; agregar `assertMedia`.
  - [x] Propagar `mediaId` en `toBudget`, `create` y `update`.
  - [x] Actualizar `BUDGET_FIXTURES` con `mediaId: ids.media.documentV2`.
  - [x] Actualizar `budgets.service.test.ts` y `t37.integration.test.ts`.

- [x] **Fase 3: Panel administrativo**
  - [x] Actualizar `budget-form.tsx` con `FileField`, `uploadAdminMedia`, validación de archivo y payload `mediaId`.
  - [x] Retirar alerta de "Totales automáticos" del formulario.
  - [x] Actualizar `presupuestos/page.tsx`: quitar columnas Aprobado/Ejecutado y ajustar descripción.
  - [x] Actualizar `presupuestos/[id]/page.tsx`: quitar `BudgetItemsManager`, totales del encabezado y sección de rubros.
  - [x] Eliminar `budget-items-manager.tsx` y `budget-items-manager.test.tsx`.
  - [x] Actualizar consecuencias de `budget-row-actions.tsx` para no mencionar rubros.

- [x] **Fase 4: Portal público**
  - [x] Actualizar `presupuesto/[year]/page.tsx`: retirar totales y tabla de rubros; mostrar notas y enlace "Descargar presupuesto" si hay `mediaId`.

- [x] **Fase 5: Pruebas y OpenAPI**
  - [x] Actualizar `budget-form.test.tsx` con pruebas de archivo obligatorio y creación con `mediaId`.
  - [x] Regenerar OpenAPI con `pnpm --filter @cpgmae/api openapi:generate`.

- [x] **Fase 6: Verificación**
  - [x] Ejecutar `pnpm --filter @cpgmae/contracts test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/api lint`, `typecheck`, `test` y `openapi:check`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a `# Finalizadas`.
