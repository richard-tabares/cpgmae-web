# Spec: 025 — Subsecciones de Transparencia y eliminación del módulo Documentos

## 1. Contexto y Objetivo

La sección administrativa de Transparencia asocia actualmente ítems de contenido directamente a las diez secciones generales obligatorias. Se requiere una jerarquía de dos niveles: cada sección general debe administrar subsecciones y cada subsección debe administrar sus propios ítems. Adicionalmente, el módulo de Documentos se elimina por completo y sus campos de publicación se integran en Medios para archivos de tipo documento. Las subsecciones de Transparencia deben poder asociar cualquier medio de la biblioteca de Medios y también enlaces externos o internos.

El portal público debe mostrar en `/transparencia` todas las secciones generales con sus subsecciones e ítems dentro del acordeón existente. La página de detalle `/transparencia/[code]` conserva su listado plano actual.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal (Admin):** Como administrador quiero crear, editar, eliminar y reordenar subsecciones dentro de cada sección general de Transparencia para organizar mejor la información pública.
- **Historia Secundaria (Admin):** Como administrador quiero agregar ítems únicamente dentro de cada subsección, seleccionando contenido existente, cualquier medio de Medios o una URL externa o interna.
- **Historia de Medios:** Como administrador quiero subir y administrar documentos desde Medios con los campos que antes pertenecían a Documentos, sin depender de una sección separada de Documentos.
- **Historia Pública:** Como visitante quiero expandir una sección general de `/transparencia` y ver sus subsecciones con todos sus ítems publicados.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en `/transparencia/[code]` para agrupar por subsecciones; conserva el listado plano agregado.
  - Búsqueda o filtros dentro del acordeón público.
  - Persistencia del estado expandido del acordeón en URL o almacenamiento local.
  - Versionado de documentos o página pública de detalle de documentos.
  - Migración de documentos existentes o de ítems actuales de Transparencia; ambos se descartan por decisión del usuario.
  - Búsqueda por sección general en Transparencia y demás pendientes de `TASK-CORRECIONES.md` no incluidos en esta spec.

## 3. Especificación de UI / UX (Estados de la Interfaz)

### Panel administrativo — Transparencia

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Se muestran las diez secciones generales ordenadas por posición. Cada tarjeta muestra datos de la sección, su estado (`No aplica`, `Sin subsecciones` o conteo de subsecciones/ítems) y el listado de subsecciones.
  - **Sección sin subsecciones:** Muestra un estado vacío indicando que aún no hay subsecciones, con el botón para agregar una.
  - **Subsección sin ítems:** Muestra un estado vacío dentro de la subsección, con su propio botón para agregar ítems.
  - **Subsección con ítems:** Muestra tabla de ítems con contenido, tipo, orden y acciones de subir, bajar y retirar.
  - **Crear/editar subsección:** Diálogo con nombre, descripción opcional y errores de validación.
  - **Eliminar subsección:** Diálogo de confirmación que advierte que se eliminarán las asociaciones de ítems de esa subsección, pero el contenido y los medios permanecerán intactos.
  - **Crear ítem:** Diálogo iniciado desde una subsección que permite escoger entre:
    - **Medio:** búsqueda y selección de cualquier medio no eliminado de Medios, con indicación de tipo y visibilidad.
    - **Enlace (URL):** título obligatorio, URL obligatoria y descripción opcional; permite URL externa (`http`/`https`) o interna iniciando con `/`.
    - **Contenido del portal:** página, norma, contrato, plan, informe, proyecto o dataset, reutilizando la búsqueda actual de contenido activo.
  - **Error:** Los errores de API se muestran con `Alert` o `toast` según el patrón existente.
- **Accesibilidad:**
  - Acciones por fila mediante botones de ícono con nombre accesible.
  - Formularios con etiquetas asociadas, mensajes de error y foco visible.
  - Diálogos con título descriptivo y cierre por teclado.

### Panel administrativo — Medios

- **Subida:**
  - Para archivos de imagen se mantienen texto alternativo, pie de foto, crédito y visibilidad.
  - Para archivos de documento se muestran campos de documento: título, descripción, tipo de documento, fecha de publicación, fuente, autor, revisión de accesibilidad y notas de accesibilidad.
- **Listado y edición:**
  - La tabla diferencia imágenes y documentos y muestra metadatos de documento cuando aplica.
  - La edición de un medio de tipo documento permite actualizar sus campos de documento además de visibilidad y metadatos generales.
- **Eliminación:** Se conserva la lógica actual de eliminación/restauración de medios.

### Portal público — `/transparencia`

- **Inicial / Por defecto:** Todas las secciones generales contraídas, en orden de posición.
- **Al expandir una sección:**
  - Se contraen las demás secciones (acordeón exclusivo).
  - Se muestra descripción, estado `No aplica` si aplica, y las subsecciones de la sección.
  - Cada subsección muestra nombre, descripción opcional y sus ítems publicados.
  - Los ítems muestran tipo, fecha, título, resumen opcional y enlace.
- **Sin subsecciones:** Mensaje indicando que la sección aún no tiene subsecciones publicadas.
- **Sin ítems en subsección:** Mensaje indicando que la subsección aún no tiene ítems publicados.
- **Enlaces:** Los enlaces internos usan navegación del sitio; los externos se abren en pestaña nueva con `rel="noopener noreferrer"`.
- **Error:** Se conserva el estado de error actual de la página con mensaje de reintento.
- **Accesibilidad:** Se mantienen `aria-expanded`, `aria-controls`, paneles con `hidden`, jerarquía de encabezados y foco visible.

## 4. Requerimientos de Datos y Validaciones

- **Subsección de Transparencia:**
  - Campos: `id`, `sectionId`, `name`, `description`, `position`, timestamps.
  - `name` obligatorio, recortado, máximo 300 caracteres.
  - `description` opcional, máximo 2000 caracteres.
  - `position` entero no negativo; el reordenamiento actualiza posiciones dentro de la sección.
  - No se permite crear subsecciones en una sección inexistente.
- **Ítem de Transparencia:**
  - Campos: `id`, `subsectionId`, `contentType`, `contentId` nullable, `linkTitle`, `linkUrl`, `linkSummary`, `position`, timestamps.
  - `contentType` permitido: `page`, `media`, `norm`, `contract`, `plan`, `report`, `project`, `dataset`, `link`.
  - Para tipos de contenido distintos de `link`, `contentId` es obligatorio y debe existir contenido asociado.
  - Para `media`, `contentId` referencia un medio no eliminado de Medios.
  - Para `link`, `contentId` es nulo y se exigen `linkTitle` y `linkUrl`; `linkSummary` es opcional.
  - `linkUrl` debe ser `http(s)://...` o una ruta interna que inicie con `/`. Se rechazan esquemas peligrosos como `javascript:`.
  - No se permiten duplicados del mismo contenido en la misma subsección.
  - Orden por `position`; al crear sin posición se asigna la siguiente disponible en la subsección.
- **Medio de tipo documento:**
  - Campos adicionales: `title`, `description`, `documentType`, `publicationDate`, `source`, `author`, `accessibilityChecked`, `accessibilityNotes`.
  - Para `kind = 'document'`: título, descripción, tipo de documento y fecha de publicación obligatorios; `accessibilityChecked` debe ser verdadero para publicar.
  - `source`, `author` y `accessibilityNotes` opcionales.
  - Para `kind = 'image'` los campos de documento permanecen nulos.
- **Visibilidad pública:**
  - Un ítem de contenido se muestra si el contenido asociado está publicado y visible.
  - Un ítem de medio se muestra si el medio es público y no está eliminado.
  - Un ítem de enlace se muestra siempre que esté creado.
  - Una subsección vacía o con ítems no visibles se muestra con su mensaje de vacío.
- **Eliminación de sección y subsección:**
  - Las secciones generales siguen sin poder eliminarse.
  - Eliminar una subsección elimina sus asociaciones de ítems (`ON DELETE CASCADE`) sin eliminar páginas, medios ni otros contenidos referenciados.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE estructurar la información de Transparencia en secciones generales, subsecciones e ítems, donde cada ítem pertenece a una única subsección.
- **RF-02:** EL SISTEMA DEBE ordenar las secciones generales y sus subsecciones por su posición.
- **RF-03:** EL SISTEMA DEBE permitir crear, editar, eliminar y reordenar subsecciones dentro de una sección general.
- **RF-04:** EL SISTEMA DEBE mostrar el botón de agregar ítem únicamente a nivel de subsección, no en la sección general.
- **RF-05:** EL SISTEMA DEBE exponer en `/transparencia` todas las secciones generales con sus subsecciones e ítems visibles dentro del acordeón.
- **RF-06:** EL SISTEMA DEBE mantener en `/transparencia/[code]` un listado plano con todos los ítems visibles agregados de las subsecciones de la sección.
- **RF-07:** EL SISTEMA DEBE eliminar el módulo Documentos del panel administrativo, de la API, del portal público, de la búsqueda y de los permisos.
- **RF-08:** EL SISTEMA DEBE integrar los campos de publicación de Documentos en Medios únicamente para archivos de tipo documento.
- **RF-09:** EL SISTEMA DEBE permitir asociar a una subsección cualquier medio no eliminado de Medios.
- **RF-10:** EL SISTEMA DEBE permitir asociar a una subsección enlaces externos e internos mediante URL.
- **RF-11:** EL SISTEMA DEBE conservar el acordeón exclusivo de `/transparencia`, de modo que solo una sección general esté expandida a la vez.
- **RF-12:** EL SISTEMA DEBE exponer los encabezados del acordeón con `aria-expanded`, `aria-controls` y paneles ocultos accesibles cuando corresponda.

### Disparados por Eventos (Event-driven)

- **RF-13:** CUANDO el administrador crea una subsección, EL SISTEMA DEBE guardarla asociada a la sección seleccionada y auditar la operación.
- **RF-14:** CUANDO el administrador edita una subsección, EL SISTEMA DEBE actualizar nombre y descripción y auditar la operación.
- **RF-15:** CUANDO el administrador elimina una subsección, EL SISTEMA DEBE solicitar confirmación, eliminar sus asociaciones de ítems y auditar la operación.
- **RF-16:** CUANDO el administrador reordena subsecciones, EL SISTEMA DEBE persistir las nuevas posiciones y auditar la operación.
- **RF-17:** CUANDO el administrador crea un ítem de tipo medio, EL SISTEMA DEBE validar que el medio exista y no esté eliminado, asignarle la subsección y auditarlo.
- **RF-18:** CUANDO el administrador crea un ítem de tipo enlace, EL SISTEMA DEBE validar título y URL permitida, guardarlo en la subsección y auditarlo.
- **RF-19:** CUANDO el administrador sube o edita un documento en Medios, EL SISTEMA DEBE validar y guardar los campos de documento correspondientes.
- **RF-20:** CUANDO el visitante activa el encabezado de una sección general contraída en `/transparencia`, EL SISTEMA DEBE expandirla y contraer las demás.
- **RF-21:** CUANDO el visitante activa el encabezado de la sección expandida, EL SISTEMA DEBE contraerla.

### Basados en Estado (State-driven)

- **RF-22:** MIENTRAS una sección general esté marcada como no aplica, EL SISTEMA DEBE mostrar “No aplica” y su justificación en lugar de sus subsecciones e ítems.
- **RF-23:** MIENTRAS una sección no tenga subsecciones, EL SISTEMA DEBE mostrar un mensaje de sección sin subsecciones.
- **RF-24:** MIENTRAS una subsección no tenga ítems visibles, EL SISTEMA DEBE mostrar un mensaje de subsección sin ítems publicados.
- **RF-25:** MIENTRAS un medio asociado a una subsección no sea público o esté eliminado, EL SISTEMA DEBE excluirlo del portal público.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-26:** SI se intenta crear un ítem con un contenido o medio inexistente o eliminado, ENTONCES EL SISTEMA DEBE rechazarlo con error de validación.
- **RF-27:** SI se intenta agregar un contenido duplicado a la misma subsección, ENTONCES EL SISTEMA DEBE rechazarlo con conflicto.
- **RF-28:** SI se intenta guardar un enlace con URL vacía, inválida o con esquema no permitido, ENTONCES EL SISTEMA DEBE rechazarlo con error de validación.
- **RF-29:** SI falla la carga inicial de `/transparencia`, ENTONCES EL SISTEMA DEBE conservar el estado de error actual con opción de reintentar.
- **RF-30:** SI un documento de Medios se marca público sin cumplir los campos obligatorios de documento o accesibilidad, ENTONCES EL SISTEMA DEBE rechazar la operación con error de validación.

### Funciones Opcionales / Condicionales

- **RF-31:** DONDE una subsección tenga descripción, EL SISTEMA DEBE mostrarla en el panel expandido del acordeón.
- **RF-32:** DONDE un enlace de ítem sea externo, EL SISTEMA DEBE abrirlo en pestaña nueva con `rel="noopener noreferrer"`; DONDE sea interno, EL SISTEMA DEBE navegar dentro del sitio.

## 6. Criterios de Aceptación

- [x] La base de datos contiene `transparency_subsections` y `transparency_items.subsection_id`; los ítems actuales de Transparencia fueron descartados.
- [x] Las tablas `documents` y `document_versions` fueron eliminadas; no existen referencias funcionales al módulo Documentos en API, admin, portal público, búsqueda ni permisos.
- [x] Medios permite subir y editar documentos con los campos de publicación integrados y valida los campos obligatorios.
- [x] El administrador puede crear, editar, eliminar y reordenar subsecciones dentro de cada sección general.
- [x] Cada subsección permite agregar ítems de contenido existente, medios de Medios y enlaces externos o internos.
- [x] Cada subsección tiene su propio botón de agregar ítems; la sección general ya no tiene botón de agregar ítems.
- [x] El administrador puede reordenar y retirar ítems dentro de cada subsección.
- [x] `/transparencia` muestra las secciones generales como acordeón exclusivo con sus subsecciones e ítems publicados.
- [x] `/transparencia` muestra mensajes de vacío por sección sin subsecciones y por subsección sin ítems.
- [x] Los medios privados o eliminados y el contenido no publicado no aparecen en el portal público.
- [x] Los enlaces externos se abren en pestaña nueva y los internos navegan dentro del sitio.
- [x] `/transparencia/[code]` conserva el listado plano de todos los ítems visibles de la sección.
- [x] Pasan lint, typecheck, pruebas unitarias, integración, build, OpenAPI, accesibilidad y e2e.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario:
  - Los ítems actuales de Transparencia y los documentos existentes se descartan.
  - Las subsecciones tienen CRUD completo y reordenamiento.
  - El módulo Documentos se elimina por completo y sus campos se integran en Medios solo para documentos.
  - Las subsecciones pueden asociar cualquier medio y URLs externas o internas.
  - Solo `/transparencia` agrupa por subsecciones; `/transparencia/[code]` conserva listado plano.
