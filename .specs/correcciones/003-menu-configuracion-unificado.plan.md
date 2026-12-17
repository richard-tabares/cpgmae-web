# Plan de Implementación: 003 — Sección única de Configuración al final del menú administrativo

**Espec de referencia:** `.specs/correcciones/003-menu-configuracion-unificado.spec.md`

## 1. Arquitectura Técnica y Stack

- **Componentes:** `apps/web/src/components/layout/admin-nav.ts` (datos del menú) y `apps/web/src/components/layout/admin-sidebar.tsx` (renderizado, sin cambios).
- **Hooks / Estado:** no se requieren.
- **Validaciones / Schemas:** no se requieren.
- **Servicios / API:** no se requieren.

El menú se define de forma estática en `ADMIN_NAV` (`AdminNavGroup[]`) y se filtra por permisos con `filterAdminNav(session)`. El sidebar es genérico respecto a los grupos, por lo que el cambio se limita a la composición de `ADMIN_NAV`.

## 2. Contratos de Datos y Esquemas

Sin cambios en tipos ni contratos. Se reutilizan:

```ts
export type AdminNavGroup = {
  label: string
  items: AdminNavItem[]
}

export type AdminNavItem = {
  href: string
  label: string
  icon: AdminIconName
  permission?: string
}
```

Resultado esperado de `ADMIN_NAV` (orden de grupos):

```ts
Panel
Contenido
Normatividad y contratación
Planeación y proyectos
PQRSD
Cumplimiento
Configuración
  Menús
  Ajustes
  Redirecciones
  Usuarios
  Roles y permisos
  Auditoría
```

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `AdminSidebar` (sin cambios) renderiza los grupos recibidos de `filterAdminNav`.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: se renderiza el grupo "Configuración" al final.
  - `Vacío`: `filterAdminNav` elimina el grupo si no quedan ítems permitidos.
  - `Cargando` / `Éxito` / `Error`: no aplican, no hay estado asíncrono nuevo.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-05** | `ADMIN_NAV` en `admin-nav.ts` | Eliminar grupos "Configuración" y "Administración" existentes y crear un único grupo "Configuración". |
| **RF-02** | `ADMIN_NAV` en `admin-nav.ts` | Colocar el grupo unificado como último elemento del array, después de "Cumplimiento". |
| **RF-03** | `ADMIN_NAV` en `admin-nav.ts` | Listar los 6 ítems en el orden definido. |
| **RF-04** | `ADMIN_NAV` en `admin-nav.ts` | Copiar `href`, `label`, `icon` y `permission` sin cambios. |
| **RF-06** | `admin-sidebar.tsx` | Reutilizar la lógica de ítem activo existente; no requiere cambios. |
| **RF-07**, **RF-08** | `filterAdminNav` en `admin-nav.ts` | Reutilizar filtrado por permisos y eliminación de grupos vacíos. |
| **RF-09** | `filterAdminNav` en `admin-nav.ts` | El filtrado existente deja solo los ítems permitidos de la sección unificada. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Actualización de datos del menú**
  - [x] En `apps/web/src/components/layout/admin-nav.ts`, eliminar el grupo `Configuración` actual (líneas 61–68).
  - [x] Eliminar el grupo `Administración` actual (líneas 87–94).
  - [x] Agregar al final de `ADMIN_NAV`, después de `Cumplimiento`, un grupo `Configuración` con los ítems Menús, Ajustes, Redirecciones, Usuarios, Roles y permisos y Auditoría, conservando `href`, `label`, `icon` y `permission`.
  - [x] Verificar que no existan otras referencias que dependan de la etiqueta "Administración" en el menú.

- [x] **Fase 2: Pruebas**
  - [x] Crear `apps/web/src/components/layout/admin-nav.test.ts` con pruebas de:
    - [x] El último grupo de `ADMIN_NAV` es `Configuración` y contiene los 6 ítems en orden.
    - [x] No existe un grupo `Administración`.
    - [x] `filterAdminNav` muestra solo ítems permitidos y oculta la sección si queda vacía.
    - [x] `filterAdminNav` con permisos solo de administración muestra únicamente Usuarios, Roles y permisos y Auditoría.

- [x] **Fase 3: Verificación**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Verificar manualmente el menú lateral y la navegación de cada ítem.
