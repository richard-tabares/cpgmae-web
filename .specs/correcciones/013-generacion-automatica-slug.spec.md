# Spec: 013 — Generación automática de slug desde el título

## 1. Contexto y Objetivo

Los formularios administrativos permiten generar el slug mediante el botón `Generar Slug`, pero el campo permanece vacío mientras el usuario diligencia el título o fuente equivalente. El objetivo es que el slug se genere automáticamente a medida que se escribe la fuente, manteniendo el campo editable y el botón `Generar Slug` como acción manual disponible.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que el campo Slug se llene automáticamente mientras escribo el título o nombre del registro, para no tener que generarlo manualmente en cada formulario.
- **Historia Secundaria:** Como administrador quiero poder editar el slug manualmente o regenerarlo con el botón `Generar Slug` cuando lo necesite.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en el portal público.
  - Cambiar el algoritmo de slugificación ni sus resultados.
  - Cambios en validaciones, permisos, endpoints o flujos de guardado.
  - Agregar nuevos campos o rediseñar los formularios.
  - Cambiar la etiqueta, ayuda o reglas del campo `Slug`.
  - Cambiar el texto o la ubicación del botón `Generar Slug`.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Registro nuevo:** El campo `Slug` comienza vacío y se actualiza automáticamente a medida que el usuario escribe el título/nombre/número/epígrafe.
  - **Edición manual del Slug:** Al escribir manualmente en el campo `Slug`, se detiene la generación automática; los cambios posteriores en la fuente no sobrescriben el valor manual.
  - **Regeneración manual:** Al pulsar `Generar Slug`, el campo se actualiza con el slug de la fuente actual y se reanuda la generación automática.
  - **Registro existente con slug personalizado:** Al abrir o editar el registro, el slug personalizado se conserva; no se sobrescribe automáticamente.
  - **Registro existente con slug automático o vacío:** Al cambiar la fuente, el slug se actualiza automáticamente.
  - **Fuente vacía:** Si la fuente queda vacía en modo automático, el slug también se vacía; si estaba en modo manual, se conserva el valor editado.
  - **Error de validación:** El mensaje de error se mantiene debajo del campo y del botón.
  - **Slug no editable:** En formularios donde el slug no es editable (edición de Roles), no se muestra ni el campo ni el botón.
  - **Cargando / Éxito / Sin Datos:** Sin cambios respecto al comportamiento actual.
- **Accesibilidad:** Se conservan la etiqueta asociada, descripción, obligatoriedad, mensaje de error, foco visible y operación por teclado del campo y del botón.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Slug:** Obligatorio. Conserva las reglas existentes de minúsculas, números y guiones.
  - **Fuentes por formulario:** Páginas, noticias, eventos, documentos, informes y galerías usan el título; proyectos, planes, datasets, menús y roles usan el nombre; normas usan el epígrafe; contratos usan el número.
  - **Botón `Generar Slug`:** Acción manual de tipo botón que no envía el formulario.
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE generar automáticamente el valor del campo `Slug` cuando cambia el campo fuente correspondiente en los 13 formularios administrativos.
- **RF-02:** EL SISTEMA DEBE conservar la fuente actual de cada formulario: título, nombre, número o epígrafe.
- **RF-03:** EL SISTEMA DEBE mantener visible el botón `Generar Slug` al lado derecho del campo `Slug`.
- **RF-04:** EL SISTEMA DEBE permitir editar manualmente el campo `Slug`.
- **RF-05:** EL SISTEMA DEBE conservar la etiqueta, ayuda, obligatoriedad, validación y mensaje de error del campo `Slug`.
- **RF-06:** EL SISTEMA NO DEBE modificar validaciones, permisos, endpoints ni flujos de guardado.
- **RF-07:** EL SISTEMA NO DEBE mostrar el campo `Slug` ni el botón `Generar Slug` cuando el slug no es editable en la edición de Roles.

### Disparados por Eventos (Event-driven)

- **RF-08:** CUANDO el usuario escribe o modifica la fuente en modo automático, EL SISTEMA DEBE actualizar el campo `Slug` con el resultado de slugificar el nuevo valor.
- **RF-09:** CUANDO el usuario edita manualmente el campo `Slug`, EL SISTEMA DEBE desactivar la generación automática para cambios posteriores de la fuente.
- **RF-10:** CUANDO el usuario pulsa `Generar Slug`, EL SISTEMA DEBE regenerar el campo desde la fuente actual.
- **RF-11:** DESPUÉS de pulsar `Generar Slug`, EL SISTEMA DEBE reanudar la generación automática ante cambios posteriores de la fuente.
- **RF-12:** CUANDO el botón `Generar Slug` está dentro de un formulario, EL SISTEMA NO DEBE disparar el envío del formulario.

### Basados en Estado (State-driven)

- **RF-13:** MIENTRAS el campo `Slug` no haya sido editado manualmente, EL SISTEMA DEBE mantenerlo sincronizado con la fuente.
- **RF-14:** MIENTRAS el campo `Slug` esté en modo manual, EL SISTEMA DEBE conservar el valor escrito por el usuario aunque cambie la fuente.
- **RF-15:** CUANDO el formulario edita un registro existente con slug personalizado, EL SISTEMA DEBE conservar ese slug sin sobrescribirlo automáticamente.
- **RF-16:** CUANDO el formulario edita un registro existente cuyo slug está vacío o coincide con el slug generado desde la fuente, EL SISTEMA DEBE actualizarlo automáticamente al cambiar la fuente.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-17:** SI la fuente queda vacía en modo automático, ENTONCES EL SISTEMA DEBE vaciar el campo `Slug`.
- **RF-18:** SI la fuente queda vacía en modo manual, ENTONCES EL SISTEMA DEBE conservar el slug escrito por el usuario.

### Funciones Opcionales / Condicionales

- **RF-19:** DONDE el formulario permita editar el slug, EL SISTEMA DEBE mostrar el campo `Slug` editable junto al botón `Generar Slug`.

## 6. Criterios de Aceptación

- [x] Al escribir el título/nombre/número/epígrafe en un registro nuevo, el slug se actualiza automáticamente.
- [x] El campo Slug sigue siendo editable manualmente.
- [x] Editar manualmente el slug impide que los cambios posteriores de la fuente lo sobrescriban.
- [x] Pulsar `Generar Slug` regenera el slug desde la fuente actual y reanuda la generación automática.
- [x] Un slug personalizado de un registro existente se conserva al cambiar la fuente.
- [x] Un slug existente vacío o igual al generado desde la fuente se actualiza automáticamente.
- [x] Si la fuente se vacía en modo automático, el slug se vacía.
- [x] El botón no envía el formulario y se conservan etiqueta, ayuda, error y accesibilidad.
- [x] Pasan lint, typecheck y pruebas de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario el respeto por la edición manual, el comportamiento en registros existentes, la reactivación de la generación automática con el botón y el vaciado del slug cuando la fuente queda vacía en modo automático.
