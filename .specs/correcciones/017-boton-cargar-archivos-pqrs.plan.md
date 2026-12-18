# Plan de Implementación: 017 — Botón “Cargar archivos” en el formulario PQRS

**Espec de referencia:** `.specs/correcciones/017-boton-cargar-archivos-pqrs.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React, Tailwind CSS, lucide-react y Vitest.
- **Componente a modificar:** `apps/web/src/features/pqrsd/pqrsd-form.tsx`.
  - Mantener el `input type="file"` oculto con `ref`, `multiple` y `accept=".pdf,.jpg,.jpeg,.png"`.
  - Añadir un botón `Button variant="secondary"` con `Icon` de `Upload` y texto fijo “Cargar archivos” que invoque `fileInputRef.current?.click()`.
  - Mantener el selector fuera del flujo visual con `sr-only` y `tabIndex={-1}`, asociado mediante `aria-describedby` al texto de ayuda.
- **Gestión de archivos:**
  - Identificar duplicados con una clave basada en nombre, tamaño y última modificación.
  - Acumular selecciones deduplicadas y validar el total contra `MAX_FILES`.
  - Rechazar selecciones inválidas conservando la selección previa.
  - Limpiar el valor del input después de cada cambio para permitir volver a seleccionar el mismo archivo.
  - Renderizar la lista de archivos con un `Button variant="tertiary"` de icono `X` y nombre accesible `Quitar archivo <nombre>`.
- **Pruebas:** `apps/web/src/features/pqrsd/pqrsd-form.test.tsx`.
  - Probar apertura del selector desde el botón.
  - Probar validación de formatos, acumulación, duplicados, límite de 3 y eliminación.
  - Probar que el botón no envía el formulario.
- **Sin cambios en API ni contratos:** se reutiliza `submitPqrsd` y el payload actual de `FormData`.

## 2. Contratos de Datos y Esquemas

Sin cambios. Se conservan:

- `pqrsdSubmissionSchema` y `pqrsdReceiptResponseSchema`.
- Límites actuales: máximo 3 archivos de 10 MB, formatos PDF, JPG/JPEG y PNG.
- Envío `multipart/form-data` con el campo `attachments`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de la sección de adjuntos:**
  - `label` “Adjuntos (opcional)”
  - Texto de ayuda de formatos y límites
  - `input type="file"` oculto con `ref` y `onChange`
  - `Button variant="secondary"` “Cargar archivos” con icono `Upload`
  - Lista `<ul>` de archivos seleccionados
    - Nombre del archivo
    - `Button variant="tertiary"` con icono `X` y `aria-label="Quitar archivo <nombre>"`
  - Mensaje de error con `role="alert"`
- **Manejo de la Matriz de Estados:**
  - `Idle`: botón “Cargar archivos” y texto de ayuda.
  - `Con archivos`: lista de archivos con acciones de quitar.
  - `Error`: mensaje de formato, tamaño o cantidad; se conserva la selección previa.
  - `Sending`: sin cambios; el botón de cargar archivos permanece en el formulario.
  - `Success`: limpieza de archivos y formulario tras la radicación.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02** | `pqrsd-form.tsx` | Input oculto con `ref` y botón secundario con icono `Upload`. |
| **RF-03, RF-12, RF-13** | `pqrsd-form.tsx` | Lista condicional de archivos y botón de quitar con `aria-label`. |
| **RF-04, RF-14** | `pqrsd-form.tsx` | `validateFiles`, deduplicación y `MAX_FILES`. |
| **RF-05, RF-11** | `pqrsd-form.tsx` | Se mantiene `submitPqrsd(payload, files)` y se limpia `files` tras éxito. |
| **RF-06** | `pqrsd-form.tsx` | `onClick={() => fileInputRef.current?.click()}`. |
| **RF-07, RF-15** | `pqrsd-form.tsx` | Manejo de `ChangeEvent` con archivos vacíos y acumulación. |
| **RF-08, RF-09** | `pqrsd-form.tsx` | Validación de nuevos archivos y del total acumulado antes de actualizar estado. |
| **RF-10, RF-16** | `pqrsd-form.tsx` | Filtrado de archivos por clave y limpieza del input. |
| **Accesibilidad** | `pqrsd-form.tsx` | Botón con nombre accesible, ayuda asociada, iconos decorativos y error con `role="alert"`. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Botón y selector accesible**
  - [x] Añadir `fileInputRef` y mantener el input oculto con `multiple` y `accept`.
  - [x] Añadir el botón secundario “Cargar archivos” con icono `Upload` que abra el selector.

- [x] **Fase 2: Gestión de archivos seleccionados**
  - [x] Implementar la acumulación sin duplicados y el límite de 3 archivos.
  - [x] Conservar la selección previa ante archivos inválidos o exceso de cantidad.
  - [x] Renderizar la lista con eliminación por archivo y nombre accesible.
  - [x] Limpiar el valor del input tras cada cambio y la lista tras el envío exitoso.

- [x] **Fase 3: Pruebas y verificación**
  - [x] Actualizar `pqrsd-form.test.tsx` para botón, apertura del selector, formatos, duplicados, límite y eliminación.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck`, `test` y `build`.
  - [x] Validar los criterios de aceptación de la spec.
