# Spec: 012 — Botón Generar Slug junto al campo Slug

## 1. Contexto y Objetivo

Los formularios del panel administrativo que generan automáticamente el slug presentan botones con textos distintos según el formulario y ubicados debajo del campo correspondiente. El objetivo es unificar la acción con el texto `Generar Slug` y ubicarla siempre al lado del campo `Slug`, manteniendo intacta la forma en que cada formulario calcula el slug.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero una acción `Generar Slug` junto al campo `Slug` para generar el slug de forma rápida y consistente en todos los formularios del panel.
- **Historia Secundaria:** Como administrador quiero que el botón conserve la misma función de generación que tenía cada formulario, para no cambiar mi flujo de trabajo.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en el portal público.
  - Cambiar la lógica de slugificación ni sus resultados.
  - Cambios en validaciones, permisos, endpoints o flujos de guardado.
  - Rediseñar los formularios o agregar nuevos campos.
  - Cambiar la etiqueta, ayuda o reglas del campo `Slug`.
  - Cambios en modales, tablas o navegación del panel.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** En los formularios que permiten editar el slug se muestra el campo `Slug` con su etiqueta, ayuda y obligatoriedad actuales, y a su derecha el botón `Generar Slug`.
  - **Generación:** Al pulsar `Generar Slug`, el valor del campo `Slug` se actualiza con el slug generado desde la misma fuente que usa el formulario.
  - **Error de validación:** El mensaje de error del campo se muestra debajo del campo y del botón, sin ocultar la acción.
  - **Formularios sin edición de slug:** Cuando el slug no es editable (por ejemplo, edición de Roles), no se muestra ni el campo ni el botón.
  - **Cargando / Éxito / Sin Datos:** Sin cambios respecto al comportamiento actual de cada formulario.
- **Accesibilidad:**
  - El campo conserva su etiqueta asociada, descripción y mensaje de error.
  - El botón es operable por teclado y tiene foco visible.
  - El campo y el botón comparten una fila alineada visualmente.
  - En anchos reducidos se mantienen lado a lado sin generar desplazamiento horizontal de la página.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Slug:** Obligatorio. Conserva las reglas de formato y validación existentes (`minúsculas, números y guiones`).
  - **Botón de generación:** Texto fijo `Generar Slug`; acción de tipo botón, no de envío del formulario.
  - **Fuente de generación:** Se conserva la fuente actual de cada formulario (título, nombre, número o epígrafe).
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar el botón de generación de slug con el texto exacto `Generar Slug` en todos los formularios administrativos que permiten generar el slug.
- **RF-02:** EL SISTEMA DEBE ubicar el botón `Generar Slug` al lado derecho del campo `Slug` dentro de la misma fila.
- **RF-03:** EL SISTEMA DEBE mantener el botón al lado del campo `Slug` en todos los anchos de viewport, incluidos los móviles.
- **RF-04:** EL SISTEMA DEBE conservar la etiqueta `Slug`, la descripción de ayuda, la obligatoriedad y el mensaje de error del campo.
- **RF-05:** EL SISTEMA DEBE conservar la misma fuente de generación de slug que usaba cada formulario antes del cambio.
- **RF-06:** EL SISTEMA DEBE cubrir los siguientes formularios: páginas, noticias, eventos, documentos, normas, informes, galerías, proyectos, planes, datasets, menús, contratos y roles.
- **RF-07:** EL SISTEMA DEBE conservar alineación vertical y altura equivalente entre el campo `Slug` y el botón `Generar Slug`.
- **RF-08:** EL SISTEMA NO DEBE cambiar el aspecto ni el comportamiento de los campos que no son `Slug`.
- **RF-09:** EL SISTEMA NO DEBE alterar validaciones, permisos, endpoints ni flujos de guardado.

### Disparados por Eventos (Event-driven)

- **RF-10:** CUANDO el usuario pulsa el botón `Generar Slug`, EL SISTEMA DEBE actualizar el campo `Slug` con el slug generado desde la fuente correspondiente del formulario.
- **RF-11:** CUANDO el botón `Generar Slug` está dentro de un formulario, EL SISTEMA NO DEBE disparar el envío del formulario.

### Basados en Estado (State-driven)

- **RF-12:** MIENTRAS el formulario se encuentre en edición de un registro donde el slug no es editable, EL SISTEMA NO DEBE mostrar el botón `Generar Slug`.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-13:** SI el campo `Slug` tiene un error de validación, ENTONCES EL SISTEMA DEBE mostrar el mensaje debajo del campo y del botón sin ocultar la acción.

### Funciones Opcionales / Condicionales

- **RF-14:** DONDE el formulario permita editar el slug, EL SISTEMA DEBE mostrar el campo `Slug` y el botón `Generar Slug` juntos.

## 6. Criterios de Aceptación

- [x] Los 13 formularios muestran el botón con el texto `Generar Slug`.
- [x] El botón aparece al lado derecho del campo `Slug` en todos los anchos de la pantalla.
- [x] La generación del slug produce los mismos valores que antes en cada formulario.
- [x] El botón no envía el formulario al pulsarse.
- [x] Se conservan la ayuda, obligatoriedad y mensajes de error del campo `Slug`.
- [x] Los formularios de edición sin slug editable no muestran el botón.
- [x] Pruebas actualizadas, lint y typecheck de la aplicación web pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario el texto `Generar Slug`, el alcance de los 13 formularios y la ubicación siempre al lado del campo en todos los anchos.
