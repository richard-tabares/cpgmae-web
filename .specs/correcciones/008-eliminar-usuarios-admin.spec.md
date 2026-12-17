# Spec: 008 — Eliminación segura de usuarios no administradores

## 1. Contexto y Objetivo

En el apartado de administración de Usuarios no existe una acción para eliminar cuentas; solo se pueden editar, desactivar, reactivar y restablecer contraseña. Se requiere permitir la eliminación de usuarios que no tengan rol administrador, restringida exclusivamente al rol `admin`. Como la auditoría y el historial PQRSD referencian a los usuarios, la eliminación será lógica y segura: el usuario se oculta del listado, pierde acceso, se anonimiza y conserva su fila para no romper referencias históricas. Además se unificará el estilo visual de los íconos de acciones de esta sección con el resto del panel.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero eliminar usuarios que no sean administradores para revocar su acceso sin afectar la auditoría ni el historial del sistema.
- **Historias Secundarias:**
  - Como administrador quiero que la acción de eliminar sea un ícono consistente con el resto del panel y tenga confirmación.
  - Como administrador quiero que no sea posible eliminar a otro administrador ni a mi propia cuenta.
  - Como usuario sin rol administrador quiero verse impedido de eliminar usuarios incluso si tengo permisos de escritura de usuarios.
- **Fuera de Alcance (Out of Scope):**
  - Eliminación física de filas de `users`.
  - Restauración de usuarios eliminados.
  - Cambiar permisos de edición, desactivación, reactivación o restablecimiento de contraseña.
  - Mostrar o administrar el historial de auditoría/PQRSD del usuario eliminado.
  - Cambiar el comportamiento de las acciones de otros módulos.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Las acciones de cada usuario se muestran solo con íconos: Editar, Desactivar/Reactivar, Restablecer contraseña y, cuando aplica, Eliminar.
  - **Acción Eliminar visible:** Solo se muestra si la sesión tiene rol `admin` y el usuario objetivo no tiene rol `admin` ni es la sesión actual.
  - **Confirmación:** Al pulsar Eliminar se abre un diálogo de confirmación destructivo; al confirmar se llama `DELETE /admin/users/:id`.
  - **Cargando:** La acción y el diálogo reflejan el estado de carga existente y bloquean envíos duplicados.
  - **Éxito:** El usuario desaparece del listado tras refrescar y se muestra un toast de éxito.
  - **Error:** Se conserva el toast de error con el mensaje de la API; si el objetivo es administrador, la API responde conflicto.
- **Estilo de íconos:** Las acciones no destructivas de edición y restablecimiento usan el estilo terciario/transparente tipo enlace del resto de listados; las destructivas usan variante `danger`; Reactivar mantiene la variante secundaria. Todas conservan área mínima 44x44 px, `aria-label` y `title`.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **deletedAt:** timestamp nullable en `users`; si no es nulo, el usuario está eliminado lógicamente.
  - **Usuario eliminado:** `isActive = false`, nombre anonimizado ("Usuario eliminado"), correo anonimizado (`eliminado-<id>@example.invalid`), `emailVerified = false`, `twoFactorEnabled = false`, `mustChangePassword = false`, `image = null`.
  - **Limpieza asociada:** se eliminan sesiones, cuentas, 2FA y roles del usuario; se limpian referencias en `login_attempts`. Se conservan las referencias históricas de auditoría y PQRSD.
  - **Autorización:** solo el rol `admin` puede ejecutar la eliminación.
  - **Objetivo permitido:** usuarios existentes, no eliminados y sin rol `admin`.
- **Respuestas Esperadas:** `DELETE /api/v1/admin/users/:id` responde `204 No Content`; responde `403` a roles distintos de `admin` y `409` al intentar eliminar administradores o la propia cuenta.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE restringir la eliminación de usuarios al rol `admin`.
- **RF-02:** EL SISTEMA NO DEBE permitir eliminar usuarios con rol `admin`.
- **RF-03:** EL SISTEMA DEBE excluir a los usuarios eliminados de listados, búsquedas, contexto de autenticación y conteo de administradores.

### Disparados por Eventos (Event-driven)
- **RF-04:** CUANDO un administrador confirma la eliminación de un usuario no admin, EL SISTEMA DEBE marcarlo como eliminado, anonimizarlo y revocar sus sesiones, cuentas y roles.
- **RF-05:** CUANDO un administrador intenta eliminar a otro administrador o a sí mismo, EL SISTEMA DEBE rechazar la operación con conflicto.
- **RF-06:** CUANDO un usuario sin rol `admin` intenta eliminar a otro usuario, EL SISTEMA DEBE responder con error de permisos.
- **RF-07:** CUANDO la eliminación termina correctamente, EL SISTEMA DEBE registrar auditoría `user.deleted` y responder 204.
- **RF-08:** CUANDO el correo de un usuario eliminado se registra nuevamente, EL SISTEMA DEBE permitirlo al haberse anonimizado el correo anterior.

### Basados en Estado (State-driven)
- **RF-09:** MIENTRAS la sesión no tenga rol `admin`, LA INTERFAZ NO DEBE mostrar la acción Eliminar.
- **RF-10:** MIENTRAS el usuario objetivo tenga rol `admin` o sea la sesión actual, LA INTERFAZ NO DEBE mostrar la acción Eliminar.
- **RF-11:** MIENTRAS el usuario esté eliminado, EL SISTEMA DEBE comportarse como si no existiera.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-12:** SI la eliminación falla, ENTONCES EL SISTEMA DEBE conservar el usuario y mostrar el error correspondiente.
- **RF-13:** SI se intenta operar sobre un usuario eliminado, ENTONCES EL SISTEMA DEBE responder como usuario no encontrado.

## 6. Criterios de Aceptación

- [x] Solo un usuario con rol `admin` ve y ejecuta la acción Eliminar.
- [x] No se puede eliminar a un administrador ni a la propia cuenta.
- [x] El usuario eliminado se oculta del listado, no puede autenticarse y sus roles/sesiones/cuentas quedan eliminados.
- [x] La fila se conserva anonimizada para auditoría y PQRSD.
- [x] El estilo de íconos de Usuarios coincide con el resto del panel y la acción Eliminar es solo ícono con tooltip y confirmación.
- [x] Pruebas, lint, typecheck y OpenAPI pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna.
