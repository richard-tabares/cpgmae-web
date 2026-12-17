# Spec: 005 — Acciones de fila con íconos en listados del panel administrativo

## 1. Contexto y Objetivo

Los listados del panel administrativo muestran las acciones por elemento (editar, subir, bajar, ver, retirar, eliminar, restaurar, descargar, aprobar, rechazar, etc.) como enlaces o botones con texto. Esto ocupa espacio horizontal en tablas y filas de varias secciones, y las acciones se repiten con estilos y estructuras duplicadas. El objetivo es representar los disparadores de acciones por elemento solo con un ícono relacionado, manteniendo su funcionamiento, permisos, confirmaciones y accesibilidad mediante `aria-label`, `title` (tooltip nativo) y áreas táctiles mínimas de 44x44 px.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que las acciones de cada elemento listado se muestren con íconos para identificar rápidamente qué puedo hacer y reducir el ruido visual en las tablas.
- **Historias Secundarias:**
  - Como usuario de lector de pantalla quiero que cada ícono anuncie la acción que realiza.
  - Como usuario de teclado quiero enfocar y activar cada ícono con foco visible.
  - Como administrador quiero que las acciones deshabilitadas o en carga sigan indicando su estado.
- **Fuera de Alcance (Out of Scope):**
  - Cambiar permisos, rutas, llamadas a API, validaciones o reglas de negocio.
  - Cambiar los textos, botones de confirmación o cancelación dentro de diálogos.
  - Cambiar botones de formularios, de envío o de carga de archivos.
  - Convertir a íconos acciones de barra/encabezado como "Agregar documento", "Exportar CSV" o "Abrir bandeja PQRSD".
  - Convertir a íconos disparadores o limpieza de un único campo dentro de formularios (`Elegir medio`, `Cambiar medio`, `Quitar` del medio seleccionado, `Quitar archivo`, `Quitar documento`).
  - Crear un componente Tooltip personalizado; se usa el tooltip nativo del navegador mediante `title`.
  - Modificar la navegación pública ni acciones fuera del panel administrativo.
  - Rediseñar la disposición de tablas, columnas o tarjetas.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Cada acción de fila/elemento se renderiza como botón o enlace solo con ícono, sin texto visible, con `aria-label` y `title` iguales al nombre de la acción (por ejemplo, "Editar", "Ver", "Retirar").
  - **Cargando:** Las acciones con estado de carga muestran el indicador de carga existente, conservan su `aria-label` y permanecen deshabilitadas mientras se procesa.
  - **Éxito:** Se conserva el comportamiento actual (toast, refresco, cierre de diálogo o navegación).
  - **Sin Datos (Empty):** Sin cambios.
  - **Error:** Sin cambios; se conservan los toasts y mensajes existentes.
  - **Deshabilitado:** El control se muestra deshabilitado, conserva su nombre accesible y no responde a clic.
- **Presentación de acciones:**
  - El ícono es decorativo para tecnología asistiva (`aria-hidden="true"`); el nombre accesible proviene del `aria-label` del control.
  - Todos los controles icono tienen área interactiva mínima de 44x44 px y foco visible con los estilos del sistema de diseño.
  - Las acciones destructivas conservan la variante de peligro; las de edición/orden conservan su variante visual actual.
  - Los disparadores de acciones con confirmación siguen abriendo el mismo diálogo; el botón de confirmación del diálogo conserva su texto.
- **Acciones incluidas y su ícono:**
  - `Editar` / `Editar sección` → `Pencil`.
  - `Subir` → `ArrowUp`.
  - `Bajar` → `ArrowDown`.
  - `Ver` / `Vista previa` / `Ver detalle` / `Ver módulo` → `Eye`.
  - `Retirar` → `Archive`.
  - `Restaurar` → `ArchiveRestore`.
  - `Eliminar` / `Eliminar definitivamente` → `Trash2`.
  - `Descargar` / `Descargar archivo` → `Download`.
  - `Aprobar` → `Check`.
  - `Rechazar` → `X`.
  - `Quitar` → `X`.
  - `Desactivar` → `UserX`.
  - `Reactivar` → `UserCheck`.
  - `Restablecer contraseña` → `KeyRound`.
  - `Enlace externo` → `ExternalLink`.
  - `Agregar` / `Agregar ítem` → `Plus`.
  - `Agregado` / `Seleccionar` / `Seleccionada` → `Check`.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Etiqueta accesible:** obligatoria en cada acción de fila. Contiene únicamente el nombre de la acción (`Editar`, `Subir`, `Bajar`, `Ver`, `Retirar`, `Eliminar`, `Restaurar`, `Descargar`, `Aprobar`, `Rechazar`, `Quitar`, `Desactivar`, `Reactivar`, `Restablecer contraseña`, `Eliminar definitivamente`).
  - **Tooltip:** `title` con el mismo texto del `aria-label`.
  - **Ícono:** decorativo; no genera nombre accesible duplicado.
  - **Área interactiva:** mínimo 44 px de ancho por 44 px de alto.
  - **Permisos:** se conservan las condiciones actuales de visibilidad por `canWrite` y `canPurge`.
- **Respuestas Esperadas:** No cambian contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE mostrar los disparadores de acciones por elemento en los listados del panel administrativo solo con un ícono, sin texto visible.
- **RF-02:** EL SISTEMA DEBE asignar a cada control de acción un `aria-label` con el nombre de la acción y un `title` con el mismo texto.
- **RF-03:** EL SISTEMA DEBE garantizar un área interactiva mínima de 44x44 px y foco visible en cada control de acción.
- **RF-04:** EL SISTEMA DEBE conservar la ruta, llamada, permiso, confirmación y efecto de cada acción existente.
- **RF-05:** EL SISTEMA DEBE usar el ícono definido para cada acción de forma consistente en todos los listados.
- **RF-06:** EL SISTEMA DEBE mantener el texto visible en los botones de diálogos, confirmaciones, formularios y acciones de barra o encabezado.
- **RF-07:** EL SISTEMA NO DEBE exponer el ícono dos veces a tecnología asistiva.
- **RF-14:** EL SISTEMA DEBE mostrar solo con ícono las acciones por elemento dentro de listas anidadas de formularios y diálogos, incluyendo documentos adjuntos, selectores de documentos y medios y acciones por sección de Transparencia.
- **RF-15:** EL SISTEMA DEBE usar `aria-label` y `title` con el nombre de la acción o estado en los botones por elemento de selectores de documentos y medios.

### Disparados por Eventos (Event-driven)
- **RF-08:** CUANDO el usuario activa un control de acción por teclado o puntero, EL SISTEMA DEBE ejecutar la misma acción que ejecutaba el control de texto anterior.
- **RF-09:** CUANDO el usuario enfoca o pasa el puntero sobre un control de acción, EL SISTEMA DEBE mostrar el tooltip nativo con el nombre de la acción.

### Basados en Estado (State-driven)
- **RF-10:** MIENTRAS una acción está cargando, EL SISTEMA DEBE mostrar el indicador de carga, conservar su nombre accesible y permanecer deshabilitada.
- **RF-11:** MIENTRAS una acción está deshabilitada, EL SISTEMA DEBE conservar su nombre accesible y no ejecutarla.
- **RF-12:** MIENTRAS la sesión carece de permiso de escritura o purga, EL SISTEMA DEBE ocultar las mismas acciones que ocultaba antes.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-13:** SI una acción falla, ENTONCES EL SISTEMA DEBE conservar el manejo de errores y los mensajes actuales.

## 6. Criterios de Aceptación

- [x] Los componentes de acciones de fila de todos los módulos del panel muestran solo íconos sin texto visible en sus disparadores.
- [x] Las acciones en línea de sublistados (FAQs, transparencia, ítems de menú, ítems de galería, rubros, recursos de dataset, documentos de contrato, taxonomías, roles, auditoría, PQRSD y reportes) usan solo íconos.
- [x] Los documentos adjuntos en formularios de páginas y noticias muestran `Subir`, `Bajar` y `Quitar` solo con íconos.
- [x] Los selectores de documentos y medios muestran `Agregar`/`Agregado` y `Seleccionar`/`Seleccionada` solo con íconos.
- [x] La acción `Agregar ítem` por sección en Transparencia se muestra solo con ícono.
- [x] Cada control tiene `aria-label` y `title` con el nombre de la acción.
- [x] Cada control tiene área interactiva de al menos 44x44 px y foco visible.
- [x] Se conservan permisos, confirmaciones, estados deshabilitados y de carga.
- [x] Los diálogos y botones de formulario/barra conservan texto visible.
- [x] Las pruebas actualizadas y nuevas pasan, junto con lint y typecheck.

## 7. Dudas Abiertas / Pendientes

- Ninguna.
