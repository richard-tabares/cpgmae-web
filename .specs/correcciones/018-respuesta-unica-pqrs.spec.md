# Spec: 018 — Respuesta pública única en PQRSD

## 1. Contexto y Objetivo

El portal administrativo permite registrar más de una respuesta pública sobre una misma PQRSD. Según la normativa aplicable del derecho de petición, cada PQRSD se resuelve con una sola respuesta dentro del término legal; las comunicaciones adicionales no constituyen nuevas respuestas públicas del mismo trámite. El objetivo es garantizar que cada PQRSD tenga como máximo una respuesta pública, conservando las notas internas y los mensajes históricos existentes.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como responsable de PQRSD quiero registrar una única respuesta pública por solicitud para cumplir el trámite legal sin emitir respuestas duplicadas.
- **Historia Secundaria:** Como responsable de PQRSD quiero seguir registrando notas internas y cerrar la solicitud después de haber respondido.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en la consulta pública de la PQRSD.
  - Edición o eliminación de respuestas públicas ya registradas.
  - Migraciones o depuración de respuestas históricas existentes.
  - Cambios al flujo de radicación, asignación, prórroga, reportes o notificaciones.
  - Cambios a contratos compartidos o al esquema de base de datos.
  - Nuevos tipos de comunicación distintos de respuesta pública y nota interna.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Sin respuesta y estado `asignada`, `en_tramite` o `vencida`:** Se muestra el formulario “Respuesta pública” con el campo “Mensaje público” y el botón “Responder públicamente”.
  - **Sin respuesta y estado `radicada`:** Se conserva el aviso que indica que primero debe asignarse o pasar a “En trámite”; no se muestra el formulario de respuesta pública.
  - **Con respuesta pública registrada:** Se oculta el formulario y el botón “Responder públicamente”; se muestra el aviso “Esta PQRSD ya tiene una respuesta pública registrada. Puedes agregar notas internas o cerrarla.”
  - **Notas internas:** El formulario de nota interna permanece disponible después de responder y hasta el cierre.
  - **Cerrada:** Se impide registrar respuestas públicas y notas internas, conservando el aviso actual.
  - **Cargando:** Sin cambios; se mantienen los estados de envío de cada formulario.
  - **Éxito:** Al registrar la primera respuesta pública se limpia el mensaje, se actualiza el detalle y se muestra la confirmación existente.
  - **Error:** Si la API rechaza una segunda respuesta pública, se muestra el mensaje de conflicto devuelto sin perder el texto ingresado.
- **Accesibilidad:** El aviso de respuesta registrada se muestra como alerta informativa; se conservan etiquetas, foco y anuncios existentes de los formularios.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Respuesta pública:** máximo una por PQRSD; se identifica como mensaje saliente (`direction = outbound`) con visibilidad pública (`visibility = public`).
  - **Primera respuesta pública:** registra el mensaje, cambia el estado a `respondida`, establece `respondedAt`, encola una única notificación `pqrsd.response` y registra auditoría.
  - **Intentos posteriores de respuesta pública:** se rechazan con `409 CONFLICT` y mensaje “La PQRSD ya tiene una respuesta pública registrada.”
  - **Notas internas:** sin límite adicional; se permiten después de responder mientras la PQRSD no esté cerrada.
  - **Datos históricos:** las PQRSD existentes con varias respuestas públicas se conservan sin modificación; la consulta pública mantiene la respuesta más reciente como hasta ahora.
- **Respuestas Esperadas:** El endpoint de mensajes administrativos devuelve el detalle actualizado en el primer registro y un error `CONFLICT` en un segundo intento público.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE permitir como máximo una respuesta pública por PQRSD.
- **RF-02:** EL SISTEMA DEBE conservar sin cambios las notas internas como mecanismo de gestión posterior a la respuesta.
- **RF-03:** EL SISTEMA DEBE conservar los mensajes históricos existentes sin eliminarlos ni modificarlos.

### Disparados por Eventos (Event-driven)

- **RF-04:** CUANDO el administrador registra la primera respuesta pública de una PQRSD abierta, EL SISTEMA DEBE guardarla, cambiar el estado a `respondida`, registrar la fecha de respuesta, notificar al ciudadano y auditar la acción.
- **RF-05:** CUANDO el administrador intenta registrar una segunda respuesta pública, EL SISTEMA DEBE rechazarla con `409 CONFLICT` y el mensaje “La PQRSD ya tiene una respuesta pública registrada.”
- **RF-06:** CUANDO el administrador registra una nota interna después de responder, EL SISTEMA DEBE guardarla sin alterar la respuesta pública ni reenviar notificaciones.
- **RF-07:** CUANDO el administrador cierra una PQRSD con respuesta pública, EL SISTEMA DEBE conservar el cierre existente.

### Basados en Estado (State-driven)

- **RF-08:** MIENTRAS una PQRSD ya tenga una respuesta pública, LA INTERFAZ DEBE ocultar el formulario de respuesta pública y mostrar el aviso de respuesta registrada.
- **RF-09:** MIENTRAS una PQRSD esté respondida, LA INTERFAZ DEBE mantener disponible únicamente la nota interna y el cambio a estado cerrada según el flujo.
- **RF-10:** MIENTRAS una PQRSD esté cerrada, EL SISTEMA DEBE impedir nuevas respuestas públicas y notas internas.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-11:** SI se intenta registrar una respuesta pública en una PQRSD que ya tiene una, ENTONCES LA API DEBE responder conflicto sin crear el mensaje ni encolar notificación.
- **RF-12:** SI la API rechaza el envío de una respuesta pública, ENTONCES LA INTERFAZ DEBE mostrar el error y conservar el texto ingresado.
- **RF-13:** SI se intenta registrar una respuesta pública en una PQRSD cerrada, ENTONCES EL SISTEMA DEBE mantener el rechazo existente.

### Funciones Opcionales / Condicionales

- **RF-14:** DONDE la PQRSD tenga respuestas públicas históricas múltiples, EL SISTEMA DEBE bloquear nuevas respuestas y mantener la visualización pública actual.

## 6. Criterios de Aceptación

- [x] Una PQRSD con respuesta pública no muestra el formulario “Respuesta pública” ni el botón “Responder públicamente”.
- [x] El detalle administrativo muestra el aviso “Esta PQRSD ya tiene una respuesta pública registrada. Puedes agregar notas internas o cerrarla.”
- [x] Un segundo intento de respuesta pública por API responde `409 CONFLICT` con el mensaje definido y no crea el mensaje.
- [x] La primera respuesta pública mantiene el cambio a `respondida`, la notificación única y la auditoría.
- [x] Las notas internas siguen funcionando después de responder y hasta el cierre.
- [x] Las PQRSD existentes con varias respuestas públicas se conservan y la consulta pública no cambia.
- [x] Pasan lint, typecheck, pruebas unitarias e integración de API, pruebas web y build.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: una sola respuesta pública por PQRSD, rechazo con `409 CONFLICT`, ocultar el formulario y mostrar aviso, conservar datos históricos sin depuración y permitir notas internas hasta el cierre.
