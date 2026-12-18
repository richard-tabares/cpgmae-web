# Spec: 016 — Radicación PQRS sin error 500 y formatos de adjuntos consistentes

## 1. Contexto y Objetivo

Al intentar radicar una PQRS en el portal público, el sistema responde con error 500 y muestra el mensaje genérico “Ocurrió un error inesperado”, tanto con adjuntos como sin ellos. La causa es que el consecutivo anual de radicación queda desincronizado cuando ya existen radicados del año y el sembrado de fixtures reinicia la secuencia a un valor anterior, provocando que el siguiente radicado generado ya exista. Adicionalmente, el formulario público permite seleccionar formatos de adjunto que la API rechaza. El objetivo es que la radicación funcione siempre con un consecutivo válido y que los formatos de adjuntos sean consistentes entre cliente y servidor.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como ciudadano quiero radicar una PQRS sin recibir un error inesperado para obtener mi número de radicado y código de consulta.
- **Historia Secundaria:** Como ciudadano quiero que el formulario solo me permita adjuntar archivos en formatos válidos para evitar errores después de enviar.
- **Fuera de Alcance (Out of Scope):**
  - Reintentos automáticos ante colisiones de radicado.
  - Cambios en el diseño, etiqueta o botón del campo de adjuntos.
  - Cambios al panel administrativo, correo transaccional, consulta pública o flujos de respuesta y prórroga.
  - Cambios en los límites de cantidad o tamaño de adjuntos.
  - Cambios al esquema de base de datos o a contratos de API.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El formulario muestra el campo de adjuntos indicando que los formatos permitidos son PDF, JPG o PNG.
  - **Cargando:** Sin cambios; se mantiene el estado de envío existente.
  - **Éxito:** La radicación responde correctamente y muestra radicado, código de consulta, fecha límite y estado.
  - **Sin Datos (Empty):** No aplica; sin cambios.
  - **Error:** Si el usuario selecciona un archivo que no es PDF, JPG o PNG, se muestra el mensaje de validación en el campo de adjuntos sin enviar la solicitud. Los errores inesperados de servidor deben dejar de ocurrir al radicar con una secuencia desincronizada.
- **Accesibilidad:** Se conservan asociación de etiqueta y ayuda con el campo de adjuntos, mensajes de error anunciados y foco visible.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Secuencia anual de radicación:** El consecutivo del año debe ser mayor o igual al máximo consecutivo existente de radicados emitidos en ese año.
  - **Radicado:** Formato `PQRSD-YYYY-NNNNNN`, único y consecutivo por año, sin reutilizar radicados existentes.
  - **Sembrado de fixtures:** No debe reducir la secuencia anual existente ni fijarla a un valor menor que el mayor radicado existente.
  - **Adjuntos permitidos:** PDF, JPG/JPEG y PNG. Máximo 3 archivos de 10 MB cada uno.
  - **Formatos no permitidos:** Cualquier archivo distinto de PDF, JPG/JPEG o PNG se rechaza en cliente y servidor con un mensaje de validación.
- **Respuestas Esperadas:** La radicación exitosa mantiene la estructura actual de acuse: radicado, código de consulta, fecha límite y estado `radicada`.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE generar cada radicado anual con un consecutivo mayor que todos los radicados existentes de ese año.
- **RF-02:** EL SISTEMA DEBE mantener la secuencia anual sin retroceder ni reutilizar radicados existentes.
- **RF-03:** EL SISTEMA DEBE aceptar como adjuntos únicamente archivos PDF, JPG/JPEG y PNG.
- **RF-04:** EL SISTEMA DEBE rechazar en el formulario público los archivos con extensiones distintas de PDF, JPG/JPEG o PNG antes de enviar la solicitud.
- **RF-05:** EL SISTEMA DEBE rechazar en la API los adjuntos cuyo tipo no sea PDF, JPG/JPEG o PNG.
- **RF-06:** EL SISTEMA DEBE indicar en el campo de adjuntos que los formatos permitidos son PDF, JPG o PNG.

### Disparados por Eventos (Event-driven)

- **RF-07:** CUANDO un ciudadano radica una PQRS con la secuencia anual por debajo del mayor radicado existente, EL SISTEMA DEBE registrar la solicitud con el siguiente consecutivo disponible y responder con el acuse.
- **RF-08:** CUANDO se ejecuta el sembrado de fixtures con radicados existentes, EL SISTEMA DEBE conservar la secuencia en un valor no menor al mayor radicado existente.
- **RF-09:** CUANDO el ciudadano selecciona un archivo no permitido, EL SISTEMA DEBE mostrar el error de validación “Solo se permiten PDF, JPG o PNG.” y no conservar el archivo seleccionado.
- **RF-10:** CUANDO el ciudadano selecciona un archivo PDF, JPG o PNG válido, EL SISTEMA DEBE mostrarlo en la lista de adjuntos seleccionados.

### Basados en Estado (State-driven)

- **RF-11:** MIENTRAS existan radicados del año con consecutivos superiores al valor guardado en la secuencia, EL SISTEMA DEBE reconciliar la secuencia antes de asignar el siguiente radicado.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-12:** SI un adjunto tiene un tipo distinto de PDF, JPG/JPEG o PNG, ENTONCES EL SISTEMA DEBE rechazarlo con un error de validación sin crear la radicación.
- **RF-13:** SI la secuencia anual está desincronizada, ENTONCES EL SISTEMA DEBE evitar el error 500 y la colisión con radicados existentes.

### Funciones Opcionales / Condicionales

- **RF-14:** DONDE el ciudadano no adjunte archivos, EL SISTEMA DEBE radicar la solicitud sin exigir adjuntos.

## 6. Criterios de Aceptación

- [x] Con un radicado `PQRSD-YYYY-000900` existente y la secuencia en `1`, la siguiente radicación genera `PQRSD-YYYY-000901` y responde 201.
- [x] Re-ejecutar el sembrado de fixtures con radicados posteriores no reduce la secuencia anual.
- [x] El formulario público acepta únicamente `.pdf`, `.jpg`, `.jpeg` y `.png` y muestra el texto de ayuda con PDF, JPG o PNG.
- [x] Seleccionar DOCX, XLSX o WEBP muestra “Solo se permiten PDF, JPG o PNG.” y no conserva el archivo.
- [x] La API rechaza WEBP y otros formatos no permitidos con error de validación.
- [x] La radicación sin adjuntos y con PDF, JPG o PNG funciona correctamente.
- [x] Pasan lint, typecheck, pruebas y build de las aplicaciones afectadas.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: reconciliar la secuencia sin reintentos automáticos, corregir el sembrado de fixtures para no retroceder, y restringir adjuntos a PDF, JPG y PNG en cliente y servidor.
