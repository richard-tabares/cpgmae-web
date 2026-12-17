# Plan de Implementación: 004 — Check de accesibilidad marcado por defecto en documentos

**Espec de referencia:** `.specs/correcciones/004-documentos-accesibilidad-marcada-por-defecto.spec.md`

## 1. Arquitectura Técnica y Stack

- **Componentes:**
  - `apps/web/src/features/admin/documents/document-form.tsx` (estado inicial del check de creación/edición).
  - `apps/web/src/features/admin/documents/document-version-form.tsx` (estado inicial y reset del check de nueva versión).
- **Hooks / Estado:** `useState` existente en ambos componentes.
- **Validaciones / Schemas:** sin cambios en `packages/contracts/src/content/documents.ts`; se reutilizan `createDocumentSchema`, `updateDocumentSchema` y `createDocumentVersionSchema`.
- **Servicios / API:** sin cambios en API ni base de datos.

## 2. Contratos de Datos y Esquemas

Sin cambios en contratos. Se conservan las reglas actuales:

```ts
// packages/contracts/src/content/documents.ts
createDocumentSchema: accessibilityChecked: z.boolean()
updateDocumentSchema: accessibilityChecked: z.boolean().optional()
createDocumentVersionSchema: accessibilityChecked: z.boolean()
```

Solo cambia el valor inicial en la interfaz:
- Creación de documento: `true`.
- Edición de documento: valor persistido (`document.accessibilityChecked`).
- Creación de nueva versión: `true`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `DocumentForm` inicializa `accessibilityChecked` con `document?.accessibilityChecked ?? true`.
  - `DocumentVersionForm` inicializa `useState(true)` y en el éxito ejecuta `setAccessibilityChecked(true)`.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: check marcado en creación de documento y nueva versión.
  - `Edición`: check refleja el valor guardado.
  - `Error de validación`: al desmarcar, se mantiene el bloqueo y el mensaje actual.
  - `Éxito en versión`: el formulario se limpia y el check vuelve a `true`.
  - `Cargando`: sin cambios.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01** | `document-form.tsx` / `document-version-form.tsx` | Mantener las validaciones `if (!accessibilityChecked)` existentes. |
| **RF-02** | `DocumentForm` | Cambiar el valor inicial a `document?.accessibilityChecked ?? true`. |
| **RF-03** | `DocumentVersionForm` | Inicializar `useState(true)`. |
| **RF-04** | `DocumentForm` | Conservar `document?.accessibilityChecked` cuando el documento existe. |
| **RF-05** | Ambos formularios | Sin cambios en el mensaje de error de submit. |
| **RF-06** | Ambos formularios | El payload usa el estado `accessibilityChecked`, que inicia en `true`. |
| **RF-07** | `DocumentVersionForm` | Cambiar el reset de éxito a `setAccessibilityChecked(true)`. |
| **RF-08** | Ambos formularios | El `onChange` sigue actualizando el estado manualmente sin sobrescribirlo. |
| **RF-09** | Ambos formularios | El manejo de error existente conserva el estado del formulario. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Valores por defecto en formularios**
  - [x] En `apps/web/src/features/admin/documents/document-form.tsx`, cambiar `accessibilityChecked: document?.accessibilityChecked ?? false` por `?? true`.
  - [x] En `apps/web/src/features/admin/documents/document-version-form.tsx`, cambiar `useState(false)` por `useState(true)`.
  - [x] En `document-version-form.tsx`, cambiar el reset tras éxito `setAccessibilityChecked(false)` por `setAccessibilityChecked(true)`.

- [x] **Fase 2: Pruebas**
  - [x] Actualizar `apps/web/src/features/admin/documents/document-form.test.tsx`:
    - [x] Verificar que el check inicia marcado en creación.
    - [x] Verificar que al desmarcarlo la validación bloquea el envío.
    - [x] Verificar que el flujo exitoso envía `accessibilityChecked: true`.
    - [x] Verificar que en edición se conserva el valor guardado.
  - [x] Actualizar `apps/web/src/features/admin/documents/document-version-form.test.tsx`:
    - [x] Verificar que el check inicia marcado.
    - [x] Verificar que al desmarcarlo la validación bloquea el envío.
    - [x] Verificar que el flujo exitoso envía `accessibilityChecked: true`.
    - [x] Verificar que tras éxito el check vuelve a marcado.

- [x] **Fase 3: Verificación**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.

- [x] **Fase 4: Documentación de tareas**
  - [x] Marcar la tarea correspondiente en `TASK-CORRECIONES.md` según el flujo del proyecto.
