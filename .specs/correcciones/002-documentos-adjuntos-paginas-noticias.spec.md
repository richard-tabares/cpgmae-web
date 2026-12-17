# Spec: 002 — Documentos adjuntos en páginas y noticias

## 1. Contexto y Objetivo

El panel administrativo ya permite cargar archivos en Medios y seleccionar imágenes de portada, pero al crear o editar una página o noticia no existe forma de asociar documentos previamente cargados en Medios. Esto obliga a duplicar cargas o a insertar enlaces manuales que no conservan orden ni trazabilidad. El objetivo es permitir asociar documentos públicos de Medios a páginas y noticias, con título personalizado y orden configurable, y mostrarlos como descargables en el detalle público y en la vista previa administrativa.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero asociar documentos públicos cargados en Medios a una página o noticia para complementar su contenido con descargables sin volver a subir archivos.
- **Historias Secundarias:**
  - Como administrador quiero buscar y seleccionar documentos públicos de Medios, asignarles un título y ordenarlos.
  - Como visitante quiero ver y descargar los documentos adjuntos en el detalle de una página o noticia.
  - Como administrador quiero que un archivo asociado no pueda retirarse ni eliminarse desde Medios mientras siga vinculado.
- **Fuera de Alcance (Out of Scope):**
  - Subir o crear archivos desde el formulario de página o noticia.
  - Asociar registros de la sección Documentos; solo se usan archivos de la biblioteca de Medios.
  - Mostrar documentos adjuntos en listados públicos, portada, búsqueda, RSS, sitemap o metadatos SEO.
  - Asociar documentos a otros módulos distintos de páginas y noticias.
  - Editar metadatos del archivo en Medios desde el formulario de página o noticia.
  - Versionar, duplicar o reemplazar archivos desde el formulario.
  - Reordenar o retirar documentos desde el sitio público.
  - Cambiar las reglas de carga, validación de tipo/tamaño o almacenamiento de Medios.
  - Permitir adjuntos obligatorios: la sección siempre es opcional.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Los formularios de página y noticia muestran una sección “Documentos adjuntos” con la lista vacía o con los documentos ya guardados, en su orden y con sus títulos. Hay un botón “Agregar documento”. En edición se precargan los adjuntos existentes.
  - **Cargando:** Mientras carga el selector de documentos se muestra indicador de carga y se impide repetir acciones. Mientras se guarda la página o noticia, se deshabilitan los botones y se muestra estado de guardado.
  - **Éxito:** Al agregar, mover, quitar o cambiar el título de un documento, la lista del formulario se actualiza de inmediato. Al guardar se muestra confirmación. La vista previa administrativa y el detalle público reflejan los adjuntos guardados.
  - **Sin Datos (Empty):** Si no hay documentos seleccionados se muestra “Sin documentos adjuntos”. Si Medios no tiene documentos públicos disponibles, el selector informa que no hay documentos públicos y sugiere cargarlos o publicarlos en Medios. Si una búsqueda no devuelve resultados, se informa que no se encontraron documentos. Si la página o noticia no tiene adjuntos, el sitio público omite la sección.
  - **Error:** Los errores de validación se muestran junto a la sección o al campo correspondiente. Si falla la carga del selector se muestra alerta y opción de reintentar. Si falla el guardado se conserva la selección y se informa el error.
- **Selector de documentos:**
  - Solo muestra archivos de Medios de tipo documento, públicos y no eliminados.
  - Cada resultado muestra nombre original, tipo y tamaño.
  - Permite búsqueda por nombre.
  - Un documento ya agregado no puede agregarse dos veces en la misma página o noticia.
  - Al seleccionar un documento se agrega al final de la lista con su nombre original como título inicial.
- **Lista de documentos seleccionados:**
  - Cada fila muestra el título editable, el nombre original del archivo y controles para subir, bajar y quitar.
  - El título es obligatorio y admite entre 1 y 200 caracteres.
  - Se permite un máximo de 20 documentos por página o noticia.
  - Los controles de movimiento y retiro tienen nombres accesibles que incluyen el título del documento.
  - El orden visual de la lista es el orden que se guarda y se publica.
- **Presentación pública y vista previa administrativa:**
  - Debajo del contenido se muestra la sección “Documentos adjuntos” con una lista ordenada.
  - Cada elemento presenta el título personalizado como enlace de descarga y, como información complementaria, el nombre original y el tamaño del archivo.
  - En la vista previa administrativa se muestra la misma sección y los mismos enlaces.
  - Todo el flujo debe ser operable por teclado y anunciar cambios de estado y reordenamientos con regiones accesibles.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Documentos adjuntos:** opcionales. Se permiten de 0 a 20 elementos por página o noticia.
  - **Documento seleccionado:** obligatorio por cada elemento. Debe ser un archivo existente en Medios, de tipo documento, público y no eliminado.
  - **Unicidad:** un mismo archivo de Medios no puede aparecer dos veces en la misma página o noticia.
  - **Título del adjunto:** obligatorio. Texto recortado de 1 a 200 caracteres. En la interfaz se inicializa con el nombre original del archivo.
  - **Orden:** se conserva el orden definido por el administrador. El primer elemento de la lista se muestra primero en la vista previa y en el sitio público.
  - **Campos existentes de página y noticia:** conservan sin cambios sus reglas de obligatoriedad, formato y longitud.
- **Respuestas Esperadas:**
  - Toda respuesta de detalle administrativo de página o noticia incluye sus documentos adjuntos en orden, con identificador del medio, título, nombre original, tipo, extensión y tamaño.
  - El detalle público de página o noticia incluye únicamente documentos adjuntos cuyo archivo de Medios sea público y no esté eliminado.
  - Las operaciones de guardado devuelven la página o noticia completa con sus adjuntos actualizados.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE permitir asociar de forma opcional documentos públicos de Medios a páginas y noticias.
- **RF-02:** EL SISTEMA DEBE aceptar únicamente archivos de Medios de tipo documento, públicos y no eliminados.
- **RF-03:** EL SISTEMA DEBE permitir un título personalizado por documento adjunto, con el nombre original como valor inicial en la interfaz.
- **RF-04:** EL SISTEMA DEBE limitar a 20 la cantidad de documentos adjuntos por página o noticia.
- **RF-05:** EL SISTEMA DEBE impedir asociar dos veces el mismo archivo de Medios a una misma página o noticia.
- **RF-06:** EL SISTEMA DEBE conservar el orden configurado de los documentos adjuntos al guardar y al mostrarlos.
- **RF-07:** EL SISTEMA DEBE mostrar los documentos adjuntos como una sección “Documentos adjuntos” debajo del contenido en el detalle público de páginas y noticias.
- **RF-08:** EL SISTEMA DEBE mostrar en el sitio público únicamente documentos adjuntos cuyo archivo de Medios sea público y no esté eliminado.
- **RF-09:** EL SISTEMA DEBE impedir retirar o eliminar definitivamente un medio mientras esté asociado a una página o noticia.
- **RF-10:** EL SISTEMA DEBE impedir cambiar a privado un medio público mientras esté asociado a una página o noticia.
- **RF-11:** EL SISTEMA DEBE conservar los permisos y validaciones existentes de páginas, noticias y Medios.
- **RF-12:** EL SISTEMA DEBE retirar un documento adjunto de la página o noticia sin eliminar el archivo de Medios.

### Disparados por Eventos (Event-driven)

- **RF-13:** CUANDO un administrador abre el selector de documentos, EL SISTEMA DEBE mostrar únicamente documentos públicos de Medios con nombre original, tipo y tamaño.
- **RF-14:** CUANDO un administrador busca un documento por nombre, EL SISTEMA DEBE filtrar los resultados del selector sin cerrarlo.
- **RF-15:** CUANDO un administrador selecciona un documento, EL SISTEMA DEBE agregarlo al final de la lista con su nombre original como título inicial.
- **RF-16:** CUANDO un administrador edita el título de un documento adjunto, EL SISTEMA DEBE actualizar el título en la lista.
- **RF-17:** CUANDO un administrador mueve un documento hacia arriba o hacia abajo, EL SISTEMA DEBE actualizar el orden y anunciar la nueva posición.
- **RF-18:** CUANDO un administrador quita un documento de la lista, EL SISTEMA DEBE eliminarlo de la selección sin borrar el archivo de Medios.
- **RF-19:** CUANDO un administrador guarda una página o noticia nueva, EL SISTEMA DEBE persistir el contenido, los documentos adjuntos y su orden en una sola operación.
- **RF-20:** CUANDO un administrador guarda cambios en una página o noticia existente, EL SISTEMA DEBE persistir la lista de documentos adjuntos recibida y su orden.
- **RF-21:** CUANDO un administrador edita una página o noticia existente, EL SISTEMA DEBE precargar los documentos adjuntos guardados con sus títulos y orden.
- **RF-22:** CUANDO un administrador abre la vista previa de una página o noticia, EL SISTEMA DEBE mostrar los documentos adjuntos en el mismo orden y con los mismos enlaces que el detalle público.
- **RF-23:** CUANDO un visitante abre el detalle público de una página o noticia con adjuntos, EL SISTEMA DEBE mostrar la sección “Documentos adjuntos” con enlaces en el orden guardado.
- **RF-24:** CUANDO se guarda un cambio de página o noticia, LA SIGUIENTE CARGA del detalle público correspondiente DEBE reflejar los documentos adjuntos actualizados.

### Basados en Estado (State-driven)

- **RF-25:** MIENTRAS una operación de carga del selector o guardado esté en curso, EL SISTEMA DEBE indicar carga y evitar envíos o acciones duplicadas.
- **RF-26:** MIENTRAS una página o noticia no tenga documentos adjuntos, EL SISTEMA DEBE permitir guardarla sin exigir adjuntos y omitir la sección “Documentos adjuntos” en el sitio público.
- **RF-27:** MIENTRAS un documento esté asociado a una página o noticia, EL SISTEMA DEBE impedir su retiro, eliminación definitiva o cambio a privado desde Medios.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-28:** SI un documento seleccionado no existe, está eliminado, no es de tipo documento o no es público, ENTONCES EL SISTEMA DEBE rechazar el guardado con un mensaje en español.
- **RF-29:** SI un documento ya está asociado a la misma página o noticia, ENTONCES EL SISTEMA DEBE rechazar la duplicación con un mensaje en español.
- **RF-30:** SI el título de un documento adjunto está vacío o supera 200 caracteres, ENTONCES EL SISTEMA DEBE mostrar el error junto al campo y impedir el guardado.
- **RF-31:** SI se intenta agregar más de 20 documentos, ENTONCES EL SISTEMA DEBE impedir agregar el documento adicional y rechazar el guardado.
- **RF-32:** SI falla la carga del selector de documentos, ENTONCES EL SISTEMA DEBE mostrar una alerta y permitir reintentar.
- **RF-33:** SI falla el guardado de la página o noticia, ENTONCES EL SISTEMA DEBE conservar la selección de documentos y mostrar el error.
- **RF-34:** SI se intenta retirar, eliminar definitivamente o hacer privado un medio asociado, ENTONCES EL SISTEMA DEBE rechazar la operación con un mensaje que indique que está asociado a una página o noticia.
- **RF-35:** SI no hay documentos públicos disponibles en Medios, ENTONCES EL SISTEMA DEBE mostrar un estado vacío con una indicación para cargarlos o publicarlos en Medios.
- **RF-36:** SI una búsqueda del selector no devuelve resultados, ENTONCES EL SISTEMA DEBE mostrar un estado vacío específico de búsqueda.

### Funciones Opcionales / Condicionales

- **RF-37:** DONDE un documento asociado deje de estar disponible públicamente, EL SISTEMA DEBE omitirlo del detalle público sin afectar los demás adjuntos.

## 6. Criterios de Aceptación

- [ ] Al crear una página con dos documentos públicos de Medios, títulos personalizados y un orden definido, los adjuntos se guardan y reaparecen igual al editar.
- [ ] Al crear una noticia con documentos adjuntos ocurre el mismo comportamiento.
- [ ] Al reordenar, cambiar título o quitar un documento y guardar, los cambios persisten en la edición, la vista previa administrativa y el sitio público.
- [ ] El detalle público de una página o noticia con adjuntos muestra la sección “Documentos adjuntos” debajo del contenido, en el orden guardado, con enlaces funcionales.
- [ ] El sitio público omite la sección cuando la página o noticia no tiene adjuntos.
- [ ] El selector solo lista documentos públicos de Medios de tipo documento y permite buscar por nombre.
- [ ] No es posible seleccionar duplicados, superar 20 documentos, dejar títulos vacíos o superar 200 caracteres.
- [ ] Guardar una página o noticia con un documento privado, eliminado o no documento muestra un error en español.
- [ ] Retirar o eliminar definitivamente un medio asociado, o cambiarlo a privado, se bloquea con un mensaje claro.
- [ ] Después de quitar la asociación, el medio puede retirarse, eliminarse o cambiarse a privado según las reglas existentes de Medios.
- [ ] Los estados de carga, vacío, error y éxito son visibles y accesibles por teclado y lector de pantalla.
- [ ] Existen pruebas de contratos, servicios, integración y componentes que cubren los flujos anteriores.
- [ ] Lint, typecheck, pruebas, build y verificación OpenAPI pasan.

## 7. Dudas Abiertas / Pendientes

Sin dudas abiertas. Decisiones confirmadas: archivos de Medios, múltiples con orden, lista pública de adjuntos, creación y edición con vista previa, solo documentos públicos, bloqueo de eliminación y título personalizado. Decisiones de diseño asumidas para validación: máximo 20 documentos por contenido, título de 1 a 200 caracteres y bloqueo de cambio a privado mientras exista asociación.
