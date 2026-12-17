# Plan de Implementación: 006 — Proyectos normativos no carga por ruta incorrecta de API

**Espec de referencia:** `.specs/correcciones/006-proyectos-normativos-ruta-api.spec.md`

## 1. Arquitectura Técnica y Stack

- **Archivos a corregir:**
  - `apps/web/src/app/(admin)/gestion/(panel)/normatividad/comentarios/page.tsx` (consulta del listado).
  - `apps/web/src/features/admin/norms/norm-project-form.tsx` (creación de proyecto).
  - `apps/web/src/features/admin/norms/norm-comment-row-actions.tsx` (moderación).
- **Pruebas a actualizar:**
  - `apps/web/src/features/admin/norms/norm-project-form.test.tsx`.
  - `apps/web/src/features/admin/norms/norm-comment-row-actions.test.tsx`.
- **Hooks / Estado:** sin cambios.
- **Validaciones / Schemas:** sin cambios.
- **Servicios / API:** el backend ya expone `/api/v1/admin/norm-comments`; solo se alinean las rutas del cliente web.

## 2. Contratos de Datos y Esquemas

Sin cambios. Rutas correctas:

```text
GET   /admin/norm-comments        → /api/v1/admin/norm-comments
POST  /admin/norm-comments        → /api/v1/admin/norm-comments
PATCH /admin/norm-comments/:id    → /api/v1/admin/norm-comments/:id
```

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - La página `NormCommentsPage` mantiene su estructura y solo cambia la ruta de lectura.
  - `NormProjectForm` y `NormCommentRowActions` conservan su comportamiento y solo cambian la ruta de envío.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: el listado carga desde el endpoint correcto.
  - `Error` / `Éxito` / `Cargando`: sin cambios.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-02** | `comentarios/page.tsx` | Leer `/admin/norm-comments` en `readAdmin`. |
| **RF-03** | `norm-project-form.tsx` | Enviar `POST /admin/norm-comments`. |
| **RF-04** | `norm-comment-row-actions.tsx` | Enviar `PATCH /admin/norm-comments/:id`. |
| **RF-05** | `comentarios/page.tsx` | Sin cambios en la validación de permisos. |
| **RF-06** | Componentes existentes | Sin cambios en `try/catch`, toasts ni mensajes. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Corrección de rutas**
  - [x] En `comentarios/page.tsx`, cambiar `/admin/norms/comments` por `/admin/norm-comments`.
  - [x] En `norm-project-form.tsx`, cambiar `/admin/norms/comments` por `/admin/norm-comments`.
  - [x] En `norm-comment-row-actions.tsx`, cambiar `/admin/norms/comments/${comment.id}` por `/admin/norm-comments/${comment.id}`.

- [x] **Fase 2: Pruebas**
  - [x] Actualizar las rutas esperadas en `norm-project-form.test.tsx`.
  - [x] Actualizar las rutas esperadas en `norm-comment-row-actions.test.tsx`.

- [x] **Fase 3: Verificación**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.

- [x] **Fase 4: Documentación de tareas**
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a `# Finalizadas`.
