# Spec: 017 — Botón “Cargar archivos” en el formulario PQRS

## 1. Contexto y Objetivo

En la sección “Adjuntos” del formulario público de radicación PQRS se muestra un campo nativo de archivos con el texto del navegador “Elegí ningún archivo seleccionado”. Se requiere reemplazarlo por un botón visible “Cargar archivos” que abra el selector de archivos y permita gestionar los archivos seleccionados antes de radicar. El objetivo es mejorar la claridad del formulario sin cambiar las reglas de formato, cantidad o tamaño de los adjuntos.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como ciudadano quiero ver un botón “Cargar archivos” en lugar del texto nativo del navegador para adjuntar soportes a mi PQRS de forma clara.
- **Historia Secundaria:** Como ciudadano quiero ver los archivos que seleccioné y poder quitarlos antes de enviar la solicitud.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en la API, contratos, validaciones de servidor o almacenamiento de archivos.
  - Cambios en los formatos permitidos (PDF, JPG/JPEG y PNG) o en los límites de 3 archivos y 10 MB.
  - Arrastrar y soltar archivos, cámara, vista previa, edición o renombrado.
  - Cambios en los demás campos del formulario PQRS o en el panel administrativo.
  - Cambios en el envío `multipart/form-data` de la radicación.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** En “Adjuntos (opcional)” se muestra el texto de ayuda, un botón secundario “Cargar archivos” con icono de subir y no se muestra texto nativo de archivo seleccionado.
  - **Selección:** Al activar el botón se abre el selector de archivos del sistema con selección múltiple y filtro por PDF, JPG/JPEG y PNG.
  - **Con archivos seleccionados:** Debajo del botón se muestra una lista con el nombre de cada archivo y un botón accesible para quitarlo.
  - **Acumulación:** Seleccionar archivos adicionales los agrega a la lista existente sin duplicados hasta el máximo de 3.
  - **Cargando:** Sin cambios; el botón de adjuntar permanece disponible mientras no se esté enviando la radicación.
  - **Éxito:** Al radicar correctamente se limpia la selección de archivos junto con el formulario.
  - **Sin Datos (Empty):** Sin archivos seleccionados, solo se muestra el botón y el texto de ayuda.
  - **Error:** Seleccionar un archivo con formato o tamaño no permitido, o una cantidad que supere 3 archivos en total, muestra el mensaje de validación en el campo de adjuntos sin agregar los archivos inválidos ni perder los ya seleccionados.
- **Accesibilidad:** El botón “Cargar archivos” tiene nombre accesible y foco visible; el campo de archivo subyacente no expone el texto nativo; cada botón de quitar indica el archivo que elimina; el texto de ayuda y los errores se asocian con el control y los errores se anuncian.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Archivos permitidos:** PDF, JPG/JPEG y PNG.
  - **Cantidad máxima:** 3 archivos acumulados.
  - **Tamaño máximo:** 10 MB por archivo.
  - **Duplicados:** Un archivo ya seleccionado no se agrega nuevamente.
  - **Selección acumulada:** Cada nueva selección se suma a la lista existente; si la suma supera 3 archivos, se rechaza la nueva selección y se conservan los archivos ya seleccionados.
  - **Quitar archivo:** Eliminar un archivo lo retira de la lista y permite seleccionarlo de nuevo.
- **Respuestas Esperadas:** Sin cambios en el payload de radicación ni en la respuesta de API; los archivos seleccionados se envían como adjuntos de la misma forma que antes.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar un botón “Cargar archivos” con icono en la sección de adjuntos en lugar del campo nativo visible.
- **RF-02:** EL SISTEMA DEBE mantener el campo de archivo subyacente asociado al botón sin mostrar el texto nativo del navegador.
- **RF-03:** EL SISTEMA DEBE mostrar una lista de archivos seleccionados con su nombre y una acción para quitarlos.
- **RF-04:** EL SISTEMA DEBE permitir máximo 3 archivos acumulados de hasta 10 MB cada uno en formatos PDF, JPG/JPEG o PNG.
- **RF-05:** EL SISTEMA DEBE conservar el envío de los archivos seleccionados como adjuntos de la solicitud.

### Disparados por Eventos (Event-driven)

- **RF-06:** CUANDO el ciudadano activa el botón “Cargar archivos”, EL SISTEMA DEBE abrir el selector de archivos del sistema.
- **RF-07:** CUANDO el ciudadano selecciona archivos válidos, EL SISTEMA DEBE agregarlos a la lista de seleccionados sin duplicados.
- **RF-08:** CUANDO el ciudadano selecciona un archivo con formato o tamaño no permitido, EL SISTEMA DEBE mostrar el mensaje de validación correspondiente y no agregar los archivos seleccionados.
- **RF-09:** CUANDO la nueva selección haría que la lista supere 3 archivos, EL SISTEMA DEBE mostrar “Puedes adjuntar máximo tres archivos.” y conservar la selección previa.
- **RF-10:** CUANDO el ciudadano activa la acción para quitar un archivo, EL SISTEMA DEBE eliminarlo de la lista de seleccionados.
- **RF-11:** CUANDO el ciudadano radica correctamente la PQRS, EL SISTEMA DEBE limpiar la lista de archivos seleccionados.

### Basados en Estado (State-driven)

- **RF-12:** MIENTRAS la lista tenga archivos seleccionados, EL SISTEMA DEBE mostrar cada nombre con su botón accesible “Quitar archivo `<nombre>`”.
- **RF-13:** MIENTRAS no haya archivos seleccionados, EL SISTEMA DEBE mostrar únicamente el botón y el texto de ayuda.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-14:** SI el ciudadano intenta agregar un archivo ya seleccionado, ENTONCES EL SISTEMA DEBE ignorarlo sin duplicarlo y sin mostrar error.
- **RF-15:** SI el ciudadano cancela el selector de archivos, ENTONCES EL SISTEMA DEBE conservar la selección existente sin mostrar error.

### Funciones Opcionales / Condicionales

- **RF-16:** DONDE el ciudadano quite un archivo y vuelva a seleccionarlo, EL SISTEMA DEBE permitir agregarlo nuevamente.

## 6. Criterios de Aceptación

- [x] La sección de adjuntos muestra un botón secundario “Cargar archivos” con icono y no muestra “Elegí ningún archivo seleccionado”.
- [x] Al pulsar “Cargar archivos” se abre el selector de archivos.
- [x] Seleccionar archivos válidos los muestra en una lista debajo del botón.
- [x] Se pueden acumular hasta 3 archivos sin duplicados; intentar agregar un cuarto muestra el error y conserva los anteriores.
- [x] Cada archivo de la lista se puede quitar con un botón accesible y luego volver a seleccionar.
- [x] Seleccionar un archivo con formato o tamaño inválido muestra el error correspondiente sin perder los archivos ya seleccionados.
- [x] La radicación exitosa limpia la lista de archivos seleccionados.
- [x] El botón y la lista son operables por teclado y con lector de pantalla.
- [x] Pasan lint, typecheck, pruebas y build de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: botón secundario con icono `Upload` y etiqueta fija “Cargar archivos”, lista con acción de eliminar, acumulación hasta 3 sin duplicados y sin contador en el botón.
