# Spec: 009 — Icono por tipo de archivo y descarga en el listado de Medios

## 1. Contexto y Objetivo

En la sección Medios del panel administrativo, el listado de archivos muestra miniaturas para las imágenes públicas. Se requiere reemplazar toda miniatura por un icono representativo del tipo de archivo en cada fila y agregar en las acciones un botón para descargar el archivo original. Así el listado queda uniforme, sin carga de imágenes, con identificación inmediata del tipo y descarga directa desde el panel.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero ver en cada archivo del listado de Medios un icono acorde a su tipo para identificarlo rápidamente sin cargar miniaturas.
- **Historia Secundaria:** Como administrador quiero descargar el archivo original desde las acciones de la fila para obtenerlo sin salir del panel.
- **Fuera de Alcance (Out of Scope):**
  - Cambiar los selectores modales de medios (selector de imágenes y documentos adjuntos).
  - Cambiar la columna "Tipo" ni agregar columnas nuevas.
  - Generar o modificar miniaturas en API/almacenamiento.
  - Cambiar la vista de galerías u otras secciones con imágenes.
  - Abrir o previsualizar el archivo al pulsar el icono.
  - Descarga masiva, empaquetado ZIP o renombrado del archivo descargado.
  - Auditar las descargas.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Cada fila muestra en la columna "Archivo" un recuadro de 48x48 px con un icono según el tipo (imagen, PDF, documento Word, hoja de cálculo u otro), junto al nombre y el MIME. En "Acciones" se muestra el botón de icono "Descargar" junto a las acciones existentes según permisos.
  - **Acción Descargar:** Es un enlace de icono (`Download`) con `aria-label` y `title` "Descargar". Al activarlo se descarga el archivo original con su nombre original.
  - **Permisos:** Descargar se muestra a usuarios con permiso `media:read` (incluidos los de solo lectura). Editar, Eliminar, Restaurar y Purgar siguen requiriendo `media:write`/`system:all`.
  - **Cargando:** Sin cambios; el icono no requiere carga adicional.
  - **Éxito:** Todos los archivos, públicos, privados o eliminados, muestran su icono de tipo y permiten descarga.
  - **Sin Datos (Empty):** Se conserva el mensaje existente "No hay medios".
  - **Error:** Se conservan los estados actuales; un tipo desconocido usa icono genérico; si el archivo no está en almacenamiento, la descarga responde 404.
- **Accesibilidad:** El icono de tipo es decorativo; el nombre y el tipo del archivo permanecen como texto visible. El botón de descarga tiene nombre accesible.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Tipo de archivo:** se determina desde `mimeType` y `extension` (con `kind` como respaldo): imagen → icono de imagen; PDF → icono de documento/PDF; DOC/DOCX → icono de documento de texto; XLS/XLSX → icono de hoja de cálculo; demás → icono de archivo genérico.
  - **Presentación:** recuadro de 48x48 px con el estilo visual actual del estado sin miniatura.
  - **Descarga admin:** sirve el archivo original de cualquier medio existente (público, privado o eliminado lógicamente mientras el archivo esté en almacenamiento), con `Content-Type` igual al MIME del medio y `Content-Disposition: attachment; filename="<originalName>"`. Nombre saneado en cabecera. Sin caché pública.
  - **Autorización de descarga:** permiso `media:read`.
- **Respuestas Esperadas:** Sin cambios en contratos de datos de medios; el endpoint de descarga admin responde con el binario del archivo o error 404/403 según corresponda.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE mostrar un icono representativo del tipo de archivo en cada fila del listado de Medios.
- **RF-02:** EL SISTEMA NO DEBE mostrar miniaturas de imagen en el listado de Medios.
- **RF-03:** EL SISTEMA DEBE tratar el icono como decorativo y mantener el nombre del archivo como texto accesible.

### Disparados por Eventos (Event-driven)
- **RF-04:** CUANDO se renderiza un medio de tipo imagen, EL SISTEMA DEBE mostrar el icono de imagen.
- **RF-05:** CUANDO se renderiza un archivo PDF, EL SISTEMA DEBE mostrar el icono de documento/PDF.
- **RF-06:** CUANDO se renderiza un archivo DOC o DOCX, EL SISTEMA DEBE mostrar el icono de documento de texto.
- **RF-07:** CUANDO se renderiza un archivo XLS o XLSX, EL SISTEMA DEBE mostrar el icono de hoja de cálculo.
- **RF-08:** CUANDO el tipo no coincide con las categorías conocidas, EL SISTEMA DEBE mostrar el icono de archivo genérico.
- **RF-11:** CUANDO el usuario activa la acción Descargar, EL SISTEMA DEBE descargar el archivo original con su nombre original.

### Basados en Estado (State-driven)
- **RF-09:** MIENTRAS un medio esté público, privado o eliminado, EL SISTEMA DEBE mostrar el icono de su tipo sin intentar cargar una miniatura.
- **RF-12:** MIENTRAS un medio esté público, privado o eliminado lógicamente, EL SISTEMA DEBE permitir su descarga a usuarios con permiso `media:read`.
- **RF-13:** MIENTRAS la sesión no tenga permiso `media:write`, LA INTERFAZ DEBE mostrar Descargar y ocultar las acciones de escritura.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-10:** SI el MIME o la extensión no están disponibles o son desconocidos, ENTONCES EL SISTEMA DEBE mostrar el icono genérico sin fallar.
- **RF-14:** SI el archivo no existe en almacenamiento, ENTONCES EL SISTEMA DEBE responder 404 sin enviar contenido.
- **RF-15:** SI un usuario sin permiso `media:read` solicita la descarga admin, ENTONCES EL SISTEMA DEBE rechazar la solicitud con error de permisos.

## 6. Criterios de Aceptación

- [x] Ninguna fila del listado de Medios renderiza una miniatura de imagen.
- [x] Cada fila muestra un icono acorde a su tipo en un recuadro de 48x48 px.
- [x] Imágenes, PDF, Word, Excel y desconocidos usan respectivamente su icono correspondiente.
- [x] Cada fila muestra la acción Descargar y descarga el archivo original con su nombre.
- [x] La descarga funciona para medios públicos, privados y eliminados lógicamente.
- [x] Un usuario sin `media:read` no puede descargar desde el endpoint admin.
- [x] Nombre del archivo y MIME permanecen visibles y accesibles.
- [x] Pruebas del mapeo, descarga, lint, typecheck, OpenAPI y pruebas web pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se aprobó que la descarga incluya medios eliminados lógicamente y esté disponible con permiso `media:read`.
