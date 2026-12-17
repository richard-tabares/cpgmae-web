# Plan de Implementación: 005 — Acciones de fila con íconos en listados del panel administrativo

**Espec de referencia:** `.specs/correcciones/005-acciones-icono-listados-admin.spec.md`

## 1. Arquitectura Técnica y Stack

- **Componente compartido nuevo:**
  - `apps/web/src/components/admin/icon-action.tsx`
    - `IconActionLink`: enlace icono con `href`, `icon`, `label` y `native` opcional para `<a>` (descargas o enlaces públicos).
    - `IconActionButton`: botón icono que envuelve `Button` de `@/components/ui` con `variant`, `onClick`, `disabled`, `isLoading`, `loadingLabel`, `type`.
    - Ambos aplican `aria-label={label}`, `title={label}`, icono decorativo con `Icon` (`decorative`, `size="sm"`) y clases de área mínima/foco.
    - Constante `actionIconClass` para enlaces: `inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-link hover:bg-surface focus-visible:focus-ring`.
- **Primitivas reutilizadas:** `Icon` y `Button` de `@/components/ui`, `lucide-react`, `Link` de `next/link`.
- **Hooks / Estado:** sin cambios; se conservan `useState`, `useRouter`, `useToast`.
- **Validaciones / Schemas:** sin cambios.
- **Servicios / API:** sin cambios.

## 2. Contratos de Datos y Esquemas

```tsx
import type { LucideIcon } from 'lucide-react'
import type { ButtonVariant } from '@/components/ui'

export type IconActionLinkProps = {
  href: string
  icon: LucideIcon
  label: string
  native?: boolean
  className?: string
}

export type IconActionButtonProps = {
  icon: LucideIcon
  label: string
  variant?: ButtonVariant
  disabled?: boolean
  isLoading?: boolean
  loadingLabel?: string
  type?: 'button' | 'submit'
  onClick?: () => void
  className?: string
}
```

Mapeo de íconos por acción:
- `Editar`, `Editar sección`: `Pencil`
- `Subir`: `ArrowUp`
- `Bajar`: `ArrowDown`
- `Ver`, `Vista previa`, `Ver detalle`, `Ver módulo`: `Eye`
- `Retirar`: `Archive`
- `Restaurar`: `ArchiveRestore`
- `Eliminar`, `Eliminar definitivamente`: `Trash2`
- `Descargar`, `Descargar archivo`: `Download`
- `Aprobar`: `Check`
- `Rechazar`, `Quitar`: `X`
- `Desactivar`: `UserX`
- `Reactivar`: `UserCheck`
- `Restablecer contraseña`: `KeyRound`
- `Enlace externo`: `ExternalLink`

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `IconActionLink` y `IconActionButton` concentran presentación, accesibilidad y tooltip.
  - Los componentes `*-row-actions` y managers de listados reemplazan enlaces/botones de texto por estos componentes.
  - `ConfirmDialog`, `Dialog`, botones de submit y acciones de barra no se modifican.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: solo ícono, `aria-label` y `title`, 44x44 px.
  - `Cargando`: `IconActionButton` delega `isLoading` y `loadingLabel` a `Button`; muestra spinner y conserva `aria-label`.
  - `Deshabilitado`: se pasa `disabled` y se conserva el nombre accesible.
  - `Error` / `Éxito`: sin cambios; se delega al manejador existente.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-05** | `icon-action.tsx` y componentes de fila | Renderizar solo `Icon` con el ícono mapeado por acción. |
| **RF-02**, **RF-09** | `IconActionLink` / `IconActionButton` | Aplicar `aria-label` y `title` con el nombre de la acción. |
| **RF-03** | `icon-action.tsx` | Clases `min-h-11 min-w-11`, `justify-center`, `focus-visible:focus-ring`. |
| **RF-04** | Componentes de fila | Conservar `href`, `onClick`, `variant`, permisos y diálogos existentes. |
| **RF-06** | Sin cambios en diálogos/formularios | No tocar `ConfirmDialog`, `Dialog`, botones de submit ni toolbar. |
| **RF-07** | `Icon` | Usar `decorative` para `aria-hidden="true"`. |
| **RF-08** | `IconActionLink` / `IconActionButton` | Mantener los mismos handlers, rutas y eventos. |
| **RF-10**, **RF-11** | `IconActionButton` | Propagar `isLoading`, `loadingLabel` y `disabled` a `Button`. |
| **RF-12** | Componentes de fila | Conservar condiciones `canWrite`, `canPurge`, `deleted`, `isSystem`, etc. |
| **RF-13** | Componentes de fila | No modificar bloques `try/catch` ni toasts. |
| **RF-14** | `content-documents-field.tsx`, `media-picker.tsx`, `transparency-manager.tsx` | Convertir acciones por elemento en listas anidadas y selectores a `IconActionButton`. |
| **RF-15** | `icon-action.tsx` y selectores | Usar `aria-label`/`title` con el nombre de la acción o estado. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Componente compartido y pruebas**
  - [x] Crear `apps/web/src/components/admin/icon-action.tsx` con `IconActionLink` e `IconActionButton`.
  - [x] Crear `apps/web/src/components/admin/icon-action.test.tsx` probando `aria-label`, `title`, ícono decorativo, `disabled` e `isLoading`.

- [x] **Fase 2: Componentes `*-row-actions` y eliminación definitiva**
  - [x] Actualizar `apps/web/src/features/admin/permanent-delete-action.tsx`.
  - [x] Actualizar `content-row-actions.tsx` y `document-row-actions.tsx`.
  - [x] Actualizar `media-row-actions.tsx`, `user-row-actions.tsx` y `role-row-actions.tsx`.
  - [x] Actualizar `norm-comment-row-actions.tsx` y `redirect-row-actions.tsx`.
  - [x] Actualizar `menu-row-actions.tsx`, `plan-row-actions.tsx`, `budget-row-actions.tsx`, `report-row-actions.tsx`.
  - [x] Actualizar `norm-row-actions.tsx`, `event-row-actions.tsx`, `gallery-row-actions.tsx`, `dataset-row-actions.tsx`, `project-row-actions.tsx` y `contract-row-actions.tsx`.

- [x] **Fase 3: Managers y acciones en línea de listados**
  - [x] Actualizar `faqs/faq-manager.tsx`.
  - [x] Actualizar `transparency/transparency-manager.tsx` (acciones por ítem y "Editar sección"; conservar "Agregar ítem" con texto).
  - [x] Actualizar `menus/menu-items-manager.tsx`.
  - [x] Actualizar `galleries/gallery-items-manager.tsx`.
  - [x] Actualizar `datasets/dataset-resources-manager.tsx`.
  - [x] Actualizar `budgets/budget-items-manager.tsx`.
  - [x] Actualizar `contracts/contract-documents-manager.tsx`.
  - [x] Actualizar `news/taxonomy-manager.tsx`.
  - [x] Actualizar `app/(admin)/gestion/(panel)/roles/page.tsx`, `auditoria/page.tsx`, `pqrsd/page.tsx` y `reportes/page.tsx` para las acciones "Ver" por fila.
  - [x] Actualizar enlaces de descarga por elemento en `contenido/documentos/[id]/page.tsx` y `pqrsd/[id]/page.tsx` si aplica como acción de fila.

- [x] **Fase 4: Pruebas**
  - [x] Actualizar `user-row-actions.test.tsx`, `role-row-actions.test.tsx`, `plan-row-actions.test.tsx`, `norm-comment-row-actions.test.tsx`, `permanent-delete-action.test.tsx`.
  - [x] Actualizar `faq-manager.test.tsx`, `menu-items-manager.test.tsx`, `gallery-items-manager.test.tsx`, `transparency-manager.test.tsx`, `budget-items-manager.test.tsx` y `contract-documents-manager.test.tsx` para usar nombres accesibles sin contexto dinámico y consultas dentro de la fila cuando haya controles repetidos.
  - [x] Revisar `e2e/admin-mutaciones.spec.ts`; los nombres "Editar" y "Retirar" deben seguir coincidiendo.
  - [x] Agregar pruebas para componentes de fila sin cobertura directa si el tiempo lo permite.

- [x] **Fase 5: Verificación y cierre**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Marcar la tarea en `TASK-CORRECIONES.md`.

- [x] **Fase 6: Ampliación a listas anidadas y selectores**
  - [x] En `apps/web/src/components/admin/content-documents-field.tsx`, reemplazar `Subir`, `Bajar` y `Quitar` por `IconActionButton` con `ArrowUp`, `ArrowDown` y `X`.
  - [x] En `content-documents-field.tsx`, reemplazar `Agregar`/`Agregado` del selector por `IconActionButton` con `Plus`/`Check` y labels `Agregar`/`Agregado`.
  - [x] Conservar con texto `Agregar documento`, `Buscar`, `Reintentar` y `Cerrar`.
  - [x] En `apps/web/src/components/admin/media-picker.tsx`, reemplazar `Seleccionar`/`Seleccionada` por `IconActionButton` con `Check` y labels `Seleccionar`/`Seleccionada`.
  - [x] Conservar con texto `Elegir medio`/`Cambiar medio`, `Quitar` del campo y `Buscar`.
  - [x] En `apps/web/src/features/admin/transparency/transparency-manager.tsx`, reemplazar `Agregar ítem` por sección por `IconActionButton` con `Plus`; conservar el botón `Agregar ítem` del diálogo.
  - [x] Actualizar `apps/web/src/components/admin/content-documents-field.test.tsx` con los nuevos nombres accesibles y consultas acotadas por fila.
  - [x] Actualizar `apps/web/src/features/admin/transparency/transparency-manager.test.tsx` con el nuevo nombre `Agregar ítem`.
  - [x] Crear `apps/web/src/components/admin/media-picker.test.tsx` verificando la selección por botón icono y su nombre accesible.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
