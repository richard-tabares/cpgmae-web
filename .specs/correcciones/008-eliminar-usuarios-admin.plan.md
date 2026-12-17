# Plan de Implementación: 008 — Eliminación segura de usuarios no administradores

**Espec de referencia:** `.specs/correcciones/008-eliminar-usuarios-admin.spec.md`

## 1. Arquitectura Técnica y Stack

- **Base de datos:** `apps/api/src/db/schema/users.ts`, migración `0015_users_soft_delete.sql` y journal.
- **API:** `apps/api/src/modules/users/users.repository.ts`, `users.service.ts`, `users.controller.ts`, `users.routes.ts`, `auth/auth-context.ts`.
- **OpenAPI:** `apps/api/src/modules/openapi/registry.ts` y snapshot.
- **Web:** `apps/web/src/app/(admin)/gestion/(panel)/usuarios/page.tsx`, `apps/web/src/features/admin/users/user-row-actions.tsx`.
- **Pruebas:** `users.service.test.ts`, `users.routes.test.ts`, `users.integration.test.ts`, `user-row-actions.test.tsx`.
- **Componentes reutilizados:** `IconActionButton`, `ConfirmDialog`, `createRequireRole`.

## 2. Contratos de Datos y Esquemas

```ts
// apps/api/src/db/schema/users.ts
deletedAt: timestamp('deleted_at', { withTimezone: true }),
```

- Columna nullable, con índice `users_deleted_at_idx`.
- No cambian los contratos de respuesta de usuarios; los eliminados nunca se devuelven.
- Correo anonimizado: `eliminado-${id}@example.invalid`.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `UsersPage` calcula `canDelete = session.roles.includes('admin')` y lo pasa a `UserRowActions`.
  - `UserRowActions` agrega estado y diálogo de eliminación; muestra `Trash2` solo si `canDelete && !isAdminTarget && !isSelf`.
  - Estilo: `Editar` y `Restablecer contraseña` usan `variant="tertiary"`; `Desactivar` y `Eliminar` usan `variant="danger"`; `Reactivar` usa `variant="secondary"`.
  - `handleDelete` llama `DELETE /admin/users/:id`, muestra toast y refresca el listado.
- **Manejo de la Matriz de Estados:**
  - `Por defecto`: íconos con `aria-label` y `title`.
  - `Cargando`: `isLoading` existente en acciones y diálogo.
  - `Éxito`: toast "Usuario eliminado" y `router.refresh()`.
  - `Error`: toast "No se pudo eliminar" con `toUserMessage(error)`.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-06** | `users.routes.ts` | Proteger `DELETE /:id` con `createRequireRole(authContextService, 'admin')`. |
| **RF-02**, **RF-05** | `users.service.ts` | `remove` rechaza objetivo con rol `admin` o `actor.userId`. |
| **RF-03**, **RF-11**, **RF-13** | `users.repository.ts`, `auth-context.ts` | Filtrar `isNull(deletedAt)` en consultas y rechazar usuarios eliminados en sesión/operaciones. |
| **RF-04** | `users.repository.ts` (`softDelete`) | Transacción: borrar sesiones, cuentas, 2FA y roles; limpiar login attempts; anonimizar y marcar `deletedAt`. |
| **RF-07** | `users.service.ts` | Registrar `user.deleted`; controller responde 204. |
| **RF-08** | `users.repository.ts` | Anonimizar correo con el id del usuario. |
| **RF-09**, **RF-10** | `usuarios/page.tsx`, `user-row-actions.tsx` | Prop `canDelete` y comprobación de rol `admin` del objetivo/self. |
| **RF-12** | `user-row-actions.tsx` | Conservar manejo de errores con toast sin cerrar el diálogo. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Base de datos**
  - [x] Agregar `deletedAt` e índice a `schema/users.ts`.
  - [x] Crear migración `0015_users_soft_delete.sql` y actualizar `meta/_journal.json`.

- [x] **Fase 2: Repositorio, servicio y autenticación**
  - [x] Filtrar `deletedAt` en `list`, `findByEmail` y `countActiveAdmins`.
  - [x] Implementar `softDelete` transaccional en el repositorio.
  - [x] Rechazar operaciones sobre usuarios eliminados en `users.service.ts`.
  - [x] Implementar `remove` con validaciones de self/admin, limpieza y auditoría.
  - [x] Rechazar usuarios con `deletedAt` en `auth-context.ts`.

- [x] **Fase 3: Endpoint y OpenAPI**
  - [x] Agregar `remove` en `users.controller.ts`.
  - [x] Registrar `DELETE /:id` con rol `admin` en `users.routes.ts`.
  - [x] Agregar endpoint DELETE en `openapi/registry.ts` y regenerar snapshot.

- [x] **Fase 4: UI**
  - [x] Pasar `canDelete` desde `usuarios/page.tsx`.
  - [x] Agregar acción `Eliminar` con `Trash2`, confirmación y llamada DELETE en `user-row-actions.tsx`.
  - [x] Ajustar variantes de `Editar` y `Restablecer contraseña` a `tertiary`.

- [x] **Fase 5: Pruebas**
  - [x] Actualizar `users.service.test.ts` con eliminación, admin objetivo y ya eliminado.
  - [x] Actualizar `users.routes.test.ts` con 204 admin y 403 no admin.
  - [x] Actualizar `users.integration.test.ts` con ocultamiento, anonimización y auditoría.
  - [x] Actualizar `user-row-actions.test.tsx` con visibilidad, confirmación, DELETE y estilos.

- [x] **Fase 6: Verificación y cierre**
  - [x] Ejecutar `pnpm --filter @cpgmae/api lint`, `typecheck`, `test` y `openapi:check`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `typecheck` y `test`.
  - [x] Mover la tarea correspondiente en `TASK-CORRECIONES.md` a `# Finalizadas`.
