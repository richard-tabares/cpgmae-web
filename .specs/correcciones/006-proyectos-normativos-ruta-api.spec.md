# Spec: 006 — Proyectos normativos no carga por ruta incorrecta de API

## 1. Contexto y Objetivo

Al ingresar a "Proyectos normativos" en el panel administrativo, la página dispara un error y no carga. La interfaz consulta `/admin/norms/comments`, pero la API expone el router de comentarios normativos en `/v1/admin/norm-comments`; la petición cae en `/v1/admin/norms/:id` con `id = "comments"` y falla. El objetivo es alinear las rutas del frontend con la API para que el listado cargue, permita crear proyectos normativos y moderar comentarios.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero ingresar a "Proyectos normativos", ver el listado y operar sobre proyectos y comentarios sin errores.
- **Fuera de Alcance (Out of Scope):**
  - Cambiar el montaje, contratos o lógica del backend.
  - Modificar permisos, reglas de negocio, validaciones o la interfaz.
  - Cambiar rutas públicas de normatividad.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** La página carga el listado de proyectos y comentarios normativos, además del formulario de creación cuando el usuario tiene permisos.
  - **Cargando:** Sin cambios.
  - **Éxito:** Crear un proyecto o moderar un comentario funciona igual que antes.
  - **Sin Datos (Empty):** Sin cambios.
  - **Error:** Se conserva el manejo de errores existente.
  - **Deshabilitado:** Sin cambios.

## 4. Requerimientos de Datos y Validaciones

- **Endpoints usados:**
  - Listado: `GET /admin/norm-comments`.
  - Creación de proyecto: `POST /admin/norm-comments`.
  - Moderación: `PATCH /admin/norm-comments/:id`.
- **Respuestas Esperadas:** No cambian contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE consultar y enviar las operaciones de comentarios normativos a `/admin/norm-comments`.

### Disparados por Eventos (Event-driven)
- **RF-02:** CUANDO el administrador ingresa a "Proyectos normativos", EL SISTEMA DEBE cargar el listado desde `/admin/norm-comments` y las normas desde `/admin/norms`.
- **RF-03:** CUANDO el administrador crea un proyecto normativo, EL SISTEMA DEBE enviar `POST /admin/norm-comments`.
- **RF-04:** CUANDO el administrador aprueba o rechaza un comentario, EL SISTEMA DEBE enviar `PATCH /admin/norm-comments/:id`.

### Basados en Estado (State-driven)
- **RF-05:** MIENTRAS el usuario carece de permiso `norms:read`, EL SISTEMA DEBE conservar el mensaje de permisos actual.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-06:** SI una operación falla, ENTONCES EL SISTEMA DEBE conservar el manejo de errores y mensajes actuales.

## 6. Criterios de Aceptación

- [x] La página "Proyectos normativos" carga sin errores.
- [x] La creación de proyectos envía la solicitud a `/admin/norm-comments`.
- [x] La moderación envía la solicitud a `/admin/norm-comments/:id`.
- [x] Las pruebas verifican las rutas correctas.
- [x] Lint, typecheck y pruebas de la app web pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna.
