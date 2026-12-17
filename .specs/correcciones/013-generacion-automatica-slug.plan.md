# Plan de Implementación: 013 — Generación automática de slug desde el título

**Espec de referencia:** `.specs/correcciones/013-generacion-automatica-slug.spec.md`

## 1. Arquitectura Técnica y Stack

- **Componente de slug:** `apps/web/src/components/admin/slug-field.tsx`.
- **Utilidad de slugificación:** `apps/web/src/features/admin/slug.ts` (`slugify`).
- **Campo compartido:** `apps/web/src/components/ui/text-field.tsx` (sin cambios).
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
- **Pruebas:** `apps/web/src/components/admin/slug-field.test.tsx` y pruebas de formularios.
- **Librerías:** React, Next.js App Router, Tailwind CSS v4, Vitest y Testing Library.

### Causa raíz

`SlugField` solo actualizaba el valor al pulsar el botón `Generar Slug`; no observaba los cambios de la fuente del slug. Cada formulario manejaba la generación manual por separado.

## 2. Contratos de Datos y Esquemas

Sin contratos de datos nuevos ni cambios en API. Se modifica la interfaz de `SlugField`:

```ts
export type SlugFieldProps = {
  value: string
  source: string
  onChange: (value: string) => void
  error?: string
}
```

- `value`: valor controlado actual del campo `Slug`.
- `source`: valor actual del campo fuente (título, nombre, número o epígrafe).
- `onChange`: notifica el nuevo valor al formulario.
- `error`: mensaje de validación del campo.

## 3. Estrategia de Componentes y UI (React)

- **`SlugField` (`'use client'`):**
  - Mantener `manualRef` con `useRef`:
    - Se inicializa en `true` cuando `value` no está vacío y es distinto de `slugify(source)`, para respetar slugs personalizados de registros existentes.
    - Se inicializa en `false` cuando el slug está vacío o coincide con el generado desde la fuente.
  - Mantener `previousSourceRef` con el último valor de `source`.
  - `useEffect` sobre `[source, value, onChange]`:
    - Salir si `source` no cambió respecto a `previousSourceRef`.
    - Actualizar `previousSourceRef`.
    - Si `manualRef` es `true`, no hacer nada.
    - Calcular `next = slugify(source)` y llamar a `onChange(next)` si difiere de `value`.
  - `handleChange` del input: marcar `manualRef = true` y llamar a `onChange(event.target.value)`.
  - `handleGenerate` del botón: marcar `manualRef = false` y llamar a `onChange(slugify(source))`.
  - Mantener `TextField` con `label="Slug"`, `description`, `required`, `error` y la acción `Button` con texto `Generar Slug` al lado.
- **Formularios:**
  - Reemplazar `onChange`/`onGenerate` por `source={...}` y `onChange={(value) => ...}`.
  - Fuentes: `form.title` (páginas, noticias, eventos, documentos, informes), `title` (galerías), `form.epigraph` (normas), `form.number` (contratos), `form.name` (proyectos, planes, datasets), `name` (menús, roles).
  - Eliminar imports de `slugify` en los formularios, ya que la lógica queda centralizada en `SlugField`.
- **Manejo de la Matriz de Estados:**
  - Registro nuevo: `value=""` y `source=""`; al escribir la fuente, el efecto actualiza el slug.
  - Edición manual: `manualRef` pasa a `true`; los cambios de fuente no sobrescriben.
  - Botón: regenera el slug y pasa `manualRef` a `false`.
  - Registro existente: slug vacío/coincidente se mantiene automático; slug personalizado queda manual.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-02**, **RF-08** | `slug-field.tsx`, 13 formularios | Efecto sobre `source` que llama a `slugify(source)` y actualiza mediante `onChange`. |
| **RF-03**, **RF-04**, **RF-05** | `slug-field.tsx`, `text-field.tsx` | Se conserva `TextField` con acción y `Button` `Generar Slug`; el input sigue controlado y editable. |
| **RF-06**, **RF-07** | 13 formularios, `role-form.tsx` | Sin cambios en validaciones/API; se conserva la condición de edición de Roles. |
| **RF-09**, **RF-13**, **RF-14** | `slug-field.tsx` | `manualRef` se activa en `handleChange` y bloquea el efecto automático. |
| **RF-10**, **RF-11**, **RF-12** | `slug-field.tsx`, `button.tsx` | `handleGenerate` regenera y limpia `manualRef`; `Button` usa `type="button"` por defecto. |
| **RF-15**, **RF-16** | `slug-field.tsx` | Inicialización de `manualRef` comparando `value` con `slugify(source)`. |
| **RF-17**, **RF-18** | `slug-field.tsx` | `slugify('')` devuelve cadena vacía y solo se aplica si `manualRef` es `false`. |
| **RF-19** | 13 formularios | `SlugField` se renderiza en los formularios con slug editable. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Componente SlugField**
  - [x] Cambiar la API de `SlugField` a `value`, `source`, `onChange(value)` y `error`.
  - [x] Implementar generación automática con `useEffect`, detección de edición manual y reactivación con el botón.

- [x] **Fase 2: Formularios administrativos**
  - [x] Integrar `source` y `onChange(value)` en los 13 formularios.
  - [x] Eliminar imports de `slugify` que quedaron sin uso.

- [x] **Fase 3: Pruebas**
  - [x] Actualizar `slug-field.test.tsx` con casos de autogeneración, edición manual, reactivación con el botón, fuente vacía y slug existente personalizado o automático.
  - [x] Actualizar `page-form.test.tsx` para verificar la autogeneración integrada en un formulario.

- [x] **Fase 4: Verificación y cierre**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Crear la spec y el plan en `.specs/correcciones/`.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a Finalizadas.
