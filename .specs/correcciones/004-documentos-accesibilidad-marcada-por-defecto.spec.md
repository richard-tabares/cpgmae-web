# Spec: 004 — Check de accesibilidad marcado por defecto en documentos

## 1. Contexto y Objetivo

Al crear un documento nuevo o una nueva versión de un documento, el formulario muestra la sección "Accesibilidad" con un check que confirma la revisión de accesibilidad. Hoy el check inicia desmarcado, lo que obliga al usuario a marcarlo manualmente en cada carga aunque la confirmación sea un requisito para guardar. El objetivo es que el check inicie marcado por defecto al crear un documento o una nueva versión, manteniendo la posibilidad de desmarcarlo y conservando la validación existente. Al editar un documento existente se debe seguir mostrando el valor previamente guardado.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que el check de revisión de accesibilidad inicie marcado al crear un documento o una nueva versión para agilizar el registro de documentos accesibles.
- **Fuera de Alcance (Out of Scope):**
  - Eliminar o hacer opcional la validación que exige el check marcado para guardar.
  - Cambiar el valor por defecto en contratos Zod, API o base de datos.
  - Marcar automáticamente el check al editar un documento existente cuyo valor guardado sea `false`.
  - Modificar los campos de notas de accesibilidad.
  - Migrar o actualizar documentos ya existentes.
  - Cambiar reglas de carga, validación o almacenamiento de archivos.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto (documento nuevo):** El formulario de creación muestra el check "Revisé la accesibilidad del documento" marcado.
  - **Inicial / Por defecto (nueva versión):** El formulario de nueva versión muestra el check "Revisé la accesibilidad de la nueva versión" marcado.
  - **Edición:** El formulario muestra el valor guardado del documento; si estaba desmarcado permanece desmarcado.
  - **Cargando:** No cambia; los botones se deshabilitan durante el guardado.
  - **Éxito:** Al crear un documento o versión con el check marcado se guarda `accessibilityChecked: true`. Tras crear una versión con éxito, el check vuelve a su estado por defecto marcado.
  - **Error:** Si el usuario desmarca el check e intenta guardar, se bloquea el envío y se muestra el mensaje de validación existente.
- **Interacción:**
  - El usuario puede desmarcar el check; el sistema no lo vuelve a marcar automáticamente mientras el formulario está abierto.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **accessibilityChecked en creación de documento:** booleano. Valor inicial en la interfaz `true`. Sigue siendo obligatorio que sea `true` para guardar.
  - **accessibilityChecked en nueva versión:** booleano. Valor inicial en la interfaz `true`. Sigue siendo obligatorio que sea `true` para guardar.
  - **accessibilityChecked en edición:** booleano. Se inicializa con el valor guardado del documento (`true` o `false`).
- **Respuestas Esperadas:** No se requieren nuevos contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE conservar la validación que exige el check de accesibilidad marcado para guardar un documento o una nueva versión.

### Disparados por Eventos (Event-driven)
- **RF-02:** CUANDO se abre el formulario de creación de un documento nuevo, EL SISTEMA DEBE mostrar marcado el check "Revisé la accesibilidad del documento".
- **RF-03:** CUANDO se abre el formulario de creación de una nueva versión, EL SISTEMA DEBE mostrar marcado el check "Revisé la accesibilidad de la nueva versión".
- **RF-04:** CUANDO se abre el formulario de edición de un documento existente, EL SISTEMA DEBE mostrar el check con el valor de accesibilidad guardado.
- **RF-05:** CUANDO el usuario desmarca el check e intenta guardar, EL SISTEMA DEBE bloquear el envío y mostrar el mensaje "Debes confirmar la revisión de accesibilidad.".
- **RF-06:** CUANDO se crea un documento o una nueva versión sin desmarcar el check, EL SISTEMA DEBE enviar `accessibilityChecked: true`.
- **RF-07:** CUANDO se crea una nueva versión exitosamente, EL SISTEMA DEBE restablecer el check a su estado marcado por defecto.

### Basados en Estado (State-driven)
- **RF-08:** MIENTRAS el formulario está abierto, EL SISTEMA NO DEBE volver a marcar automáticamente el check después de que el usuario lo desmarca.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-09:** SI el guardado falla, ENTONCES EL SISTEMA DEBE conservar el valor actual del check y mostrar el error correspondiente.

## 6. Criterios de Aceptación

- [x] Al abrir la creación de un documento nuevo, el check de accesibilidad está marcado.
- [x] Al abrir la creación de una nueva versión, el check de accesibilidad está marcado.
- [x] Al editar un documento existente se muestra el valor guardado del check.
- [x] Si se desmarca el check, el guardado se bloquea con el mensaje existente.
- [x] Crear un documento o versión con el check marcado envía `accessibilityChecked: true`.
- [x] Tras crear una versión con éxito, el check queda marcado nuevamente.
- [x] Lint, typecheck y pruebas de la app web pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna.
