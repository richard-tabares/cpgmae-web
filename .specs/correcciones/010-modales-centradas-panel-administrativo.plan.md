# Plan de Implementación: 010 — Modales centradas en el panel administrativo

**Espec de referencia:** `.specs/correcciones/010-modales-centradas-panel-administrativo.spec.md`

## 1. Arquitectura Técnica y Stack

- **Componente compartido:** `apps/web/src/components/ui/dialog.tsx`.
- **Confirmaciones:** `apps/web/src/components/ui/confirm-dialog.tsx` reutiliza `Dialog`, por lo que queda cubierto sin cambios.
- **Prueba de componente:** `apps/web/src/components/ui/dialog.test.tsx`.
- **Librerías:** React, Tailwind CSS v4, Vitest y Testing Library.
- **Sin cambios** en API, contratos, base de datos ni en los componentes que consumen `Dialog`.

### Causa raíz

El `<dialog>` nativo abierto con `showModal()` se centra mediante el estilo de agente de usuario `dialog:modal { margin: auto }`. El preflight de Tailwind CSS v4 aplica `margin: 0` a todos los elementos, anulando ese margen automático. Por eso el diálogo queda anclado a la parte superior izquierda del viewport.

## 2. Contratos de Datos y Esquemas

Sin contratos de datos nuevos. Se conserva la interfaz pública:

```ts
export type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}
```

## 3. Estrategia de Componentes y UI (React)

- **Clase base del `<dialog>`:**
  - Agregar `fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col overflow-hidden open:flex`; `open:flex` asegura que el diálogo permanezca oculto hasta que se abra con `showModal()`.
  - `fixed inset-0 m-auto` centra horizontal y verticalmente sin depender de los márgenes del navegador.
  - Mantener `sizeClasses` (`sm: max-w-md`, `md: max-w-2xl`, `lg: max-w-4xl`).
- **Estructura interna:**
  - Cabecera con `shrink-0`.
  - Cuerpo con `min-h-0 flex-1 overflow-y-auto overscroll-contain`, reemplazando `max-h-[70vh] overflow-y-auto`.
  - Pie con `shrink-0`.
- **Manejo de la Matriz de Estados:**
  - `Abierta`: centrada, dentro del viewport; desplazamiento interno del cuerpo si el contenido es largo.
  - `Cerrada`: sin cambios; se conserva `showModal`/`close`, bloqueo de scroll del documento y manejo de `cancel` (Escape).

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-06** | `dialog.tsx` | Clases `fixed inset-0 m-auto` en el `<dialog>`. |
| **RF-02**, **RF-03** | `dialog.tsx` | `w-[calc(100%-2rem)]`, `max-h-[calc(100dvh-2rem)]` y `sizeClasses`. |
| **RF-04**, **RF-07** | `dialog.tsx` | Se conservan `aria-*`, botón Cerrar, evento `cancel` y `onClose`. |
| **RF-05** | `confirm-dialog.tsx` y consumidores | Sin cambios en props ni contenido. |
| **RF-08** | `dialog.tsx` | Layout flex en columna con cuerpo `min-h-0 flex-1 overflow-y-auto` y cabecera/pie `shrink-0`. |
| **RF-09** | `dialog.tsx` | Se conserva `document.body.style.overflow = 'hidden'` al abrir. |
| **RF-10** | `dialog.tsx` | Ancho y alto máximos relativos al viewport con `calc(... - 2rem)`. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Componente Dialog**
  - [x] Aplicar las clases de centrado y ajuste al viewport en `dialog.tsx`.
  - [x] Ajustar cabecera, cuerpo y pie a layout flex con scroll interno del cuerpo.

- [x] **Fase 2: Pruebas**
  - [x] Crear `apps/web/src/components/ui/dialog.test.tsx` con pruebas de clases de centrado y ajuste, tamaño por `size`, título/descripción accesibles, cierre con Escape y botón Cerrar.

- [x] **Fase 3: Verificación y cierre**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [ ] Revisar visualmente una modal confirmatoria, una de edición y una de biblioteca/transparencia en escritorio y móvil.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a Finalizadas.
