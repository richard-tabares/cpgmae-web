# Plan de Implementación: 012 — Botón Generar Slug junto al campo Slug

**Espec de referencia:** `.specs/correcciones/012-boton-generar-slug.spec.md`

## 1. Arquitectura Técnica y Stack

- **Campo compartido:** `apps/web/src/components/ui/text-field.tsx`.
- **Componente de slug:** `apps/web/src/components/admin/slug-field.tsx`.
- **Formularios administrativos:**
  - `apps/web/src/features/admin/pages/page-form.tsx`
  - `apps/web/src/features/admin/news/news-form.tsx`
  - `apps/web/src/features/admin/events/event-form.tsx`
  - `apps/web/src/features/admin/documents/document-form.tsx`
  - `apps/web/src/features/admin/norms/norm-form.tsx`
  - `apps/web/src/features/admin/reports/report-form.tsx`
  - `apps/web/src/features/admin/galleries/gallery-form.tsx`
  - `apps/web/src/features/admin/projects/project-form.tsx`
  - `apps/web/src/features/admin/plans/plan-form.tsx`
  - `apps/web/src/features/admin/datasets/dataset-form.tsx`
  - `apps/web/src/features/admin/menus/menu-form.tsx`
  - `apps/web/src/features/admin/contracts/contract-form.tsx`
  - `apps/web/src/features/admin/roles/role-form.tsx`
- **Pruebas:** archivos `*.test.tsx` de los formularios y `apps/web/src/components/admin/slug-field.test.tsx`.
- **Librerías:** React, Next.js App Router, Tailwind CSS v4, Vitest y Testing Library.

### Causa raíz

Cada formulario replica el bloque `TextField name="slug"` seguido de un `Button` con texto variable (`Generar desde el título`, `Generar desde el nombre` o `Generar desde el número`) en una columna, por lo que el texto no es consistente y el botón queda debajo del campo.

## 2. Contratos de Datos y Esquemas

Sin contratos de datos nuevos ni cambios en API. Se agrega una prop opcional al campo compartido:

```ts
export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'id'> & {
  id?: string
  label: string
  description?: string
  error?: string
  required?: boolean
  containerClassName?: string
  action?: ReactNode
}
```

Se crea un componente reutilizable:

```ts
export type SlugFieldProps = {
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  onGenerate: () => void
  error?: string
}
```

## 3. Estrategia de Componentes y UI (React)

- **`TextField`:**
  - Si no recibe `action`, renderiza el `<input>` como hasta ahora.
  - Si recibe `action`, renderiza una fila `flex items-start gap-2` con el campo en un contenedor `min-w-0 flex-1` y la acción en un contenedor `shrink-0`.
  - La etiqueta, descripción y error siguen renderizándose desde `Field` debajo de la fila.
- **`SlugField`:**
  - Encapsula `TextField` con `name="slug"`, `label="Slug"`, `description="Minúsculas, números y guiones."`, `required`.
  - Pasa como `action` un `Button variant="secondary"` con `className="whitespace-nowrap"` y texto `Generar Slug`. `Button` tiene `type="button"` por defecto, por lo que no dispara el submit.
- **Formularios:**
  - Sustituir el bloque de `TextField` + `Button` del slug por `<SlugField value={...} onChange={...} error={errors.slug} onGenerate={() => ...} />`.
  - Conservar en `onGenerate` la fuente actual: `form.title`, `form.name`, `form.number` o `form.epigraph`, según el formulario.
  - En `role-form.tsx`, el bloque de edición sin slug editable permanece sin `SlugField`.
- **Manejo de la Matriz de Estados:**
  - Inicial: campo y botón en la misma fila; ayuda debajo.
  - Error: el mensaje de `Field` aparece debajo de la fila.
  - Edición sin slug: no se renderiza `SlugField`.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01** | `slug-field.tsx` | Texto fijo `Generar Slug` en el botón compartido. |
| **RF-02**, **RF-03**, **RF-07** | `text-field.tsx`, `slug-field.tsx` | Fila `flex items-start gap-2` con input `min-w-0 flex-1`, acción `shrink-0` y botón `whitespace-nowrap`. |
| **RF-04** | `slug-field.tsx`, `field.tsx` | Se conservan `label`, `description`, `required` y `error` del `TextField`. |
| **RF-05**, **RF-10** | 13 formularios | Cada `onGenerate` mantiene su `slugify(...)` con la fuente original. |
| **RF-06** | 13 formularios | Reemplazo del bloque de slug por `SlugField` en todos los formularios listados. |
| **RF-08** | `text-field.tsx` | El comportamiento sin `action` no cambia. |
| **RF-09** | 13 formularios | No se modifican esquemas, llamadas a API ni permisos. |
| **RF-11** | `button.tsx` | `Button` usa `type="button"` por defecto. |
| **RF-12** | `role-form.tsx` | Se mantiene la condición `role === undefined` para mostrar el campo. |
| **RF-13** | `text-field.tsx`, `field.tsx` | `Field` renderiza el error después de los hijos (fila campo + acción). |
| **RF-14** | `slug-field.tsx` | Renderiza campo y acción juntos cuando se usa en formularios editables. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Componente compartido**
  - [x] Agregar la prop opcional `action` a `TextField` con layout en fila.
  - [x] Crear `apps/web/src/components/admin/slug-field.tsx` con el botón `Generar Slug`.

- [x] **Fase 2: Formularios administrativos**
  - [x] Integrar `SlugField` en los 13 formularios que generan slug.
  - [x] Conservar la fuente de generación de cada formulario.

- [x] **Fase 3: Pruebas**
  - [x] Actualizar las pruebas de los 13 formularios para usar `Generar Slug`.
  - [x] Crear `slug-field.test.tsx` para verificar campo, botón, ayuda accesible y generación.

- [x] **Fase 4: Verificación y cierre**
  - [x] Confirmar que no quede el texto `Generar desde` en el panel.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a Finalizadas.
