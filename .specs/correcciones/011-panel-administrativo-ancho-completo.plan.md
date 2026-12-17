# Plan de Implementación: 011 — Panel administrativo a ancho completo

**Espec de referencia:** `.specs/correcciones/011-panel-administrativo-ancho-completo.spec.md`

## 1. Arquitectura Técnica y Stack

- **Layout principal:** `apps/web/src/components/layout/admin-shell.tsx`.
- **Pantallas fuera del shell:** `apps/web/src/app/(admin)/gestion/seguridad/page.tsx` y `apps/web/src/app/(admin)/gestion/cambiar-contrasena/page.tsx`.
- **Sidebar:** `apps/web/src/components/layout/admin-sidebar.tsx` (sin cambios).
- **Tablas:** `apps/web/src/components/ui/table.tsx` (sin cambios).
- **Modales:** `apps/web/src/components/ui/dialog.tsx` (sin cambios).
- **Formularios:** `apps/web/src/features/admin/**` (sin cambios de ancho; los campos usan `w-full`).
- **Librerías:** React, Next.js App Router, Tailwind CSS v4, Vitest.

### Causa raíz

`AdminShell` aplica `max-w-7xl` y `mx-auto`, limitando el ancho del panel y centrándolo. Las páginas de seguridad y cambio de contraseña aplican `max-w-2xl` y `max-w-xl` con `mx-auto`.

## 2. Contratos de Datos y Esquemas

Sin contratos nuevos ni cambios en API. Se conserva la interfaz pública:

```ts
export function AdminShell({ session, children }: { session: AuthMeData; children: ReactNode })
```

## 3. Estrategia de Componentes y UI (React)

- **AdminShell:**
  - Reemplazar el contenedor `mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4` por `flex w-full flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 2xl:px-10`.
  - Mantener `w-full`, `<main className="min-w-0 flex-1 pb-12">` y `AdminSidebar` con `lg:w-64 lg:shrink-0`.
- **Seguridad y cambio de contraseña:**
  - Reemplazar los contenedores con `max-w-2xl` y `max-w-xl` por `flex w-full flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8 2xl:px-10`.
  - `MfaEnrollment` y `ChangePasswordForm` ya usan contenedores flex de ancho completo y campos `w-full`; no requieren cambios.
- **Resto del panel:** grids, listados, tablas y modales no se modifican.
- **Manejo de la Matriz de Estados:** Idle, carga, éxito, vacío y error continúan gestionados por cada pantalla; solo cambia el contenedor de layout.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-03**, **RF-14** | `admin-shell.tsx`, `seguridad/page.tsx`, `cambiar-contrasena/page.tsx` | Eliminar `max-w-*` y `mx-auto` de los contenedores de layout. |
| **RF-02** | `admin-shell.tsx` y páginas administrativas externas | Clases responsivas `px-4 sm:px-6 lg:px-8 2xl:px-10`. |
| **RF-04** | `admin-sidebar.tsx` | Se conserva `lg:w-64 lg:shrink-0`. |
| **RF-05**, **RF-11**, **RF-12** | `admin-sidebar.tsx`, `admin-shell.tsx` | Sin cambios en breakpoint `lg`, estado `open` y layout `flex-col lg:flex-row`. |
| **RF-06** | `features/admin/**`, `components/ui/text-field.tsx` | Campos `w-full` y contenedores sin `max-w` propio. |
| **RF-07** | `components/ui/dialog.tsx` | Sin cambios en `sizeClasses` (`max-w-md`, `max-w-2xl`, `max-w-4xl`). |
| **RF-08** | `features/admin/**` | Sin cambios en utilidades de grid. |
| **RF-09**, **RF-13** | `components/ui/table.tsx` | Se conserva `overflow-x-auto` en el contenedor de tabla. |
| **RF-10** | `admin-shell.tsx`, `table.tsx` | `min-w-0` en `<main>` y overflow interno en tablas; verificación en viewports. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Layout principal**
  - [x] Quitar `max-w-7xl` y `mx-auto` de `admin-shell.tsx` y aplicar padding fluido.

- [x] **Fase 2: Pantallas administrativas externas**
  - [x] Quitar `max-w-2xl` y `mx-auto` de `seguridad/page.tsx` y aplicar padding fluido.
  - [x] Quitar `max-w-xl` y `mx-auto` de `cambiar-contrasena/page.tsx` y aplicar padding fluido.

- [x] **Fase 3: Verificación**
  - [x] Confirmar ausencia de contenedores `max-w-*` en rutas `/gestion` (excepto descripciones y modales).
  - [ ] Revisar en navegador viewports 320, 768, 1024, 1440 y 2560 px sin desplazamiento horizontal global.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a Finalizadas.
