# Spec: 020 — Acordeón de transparencia en el portal público

## 1. Contexto y Objetivo

La página pública `/transparencia` presenta las diez secciones obligatorias como una cuadrícula de tarjetas con solo tres contenidos recientes por sección. El objetivo es reemplazar esa presentación por un acordeón de una sola sección expandida a la vez, donde cada sección muestre todos sus ítems publicados al expandirse, manteniendo la navegación a la página de detalle de cada sección.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero expandir las secciones de Transparencia tipo acordeón para consultar todos los ítems publicados de una sección sin salir de `/transparencia`.
- **Historia Secundaria:** Como visitante quiero que al abrir una sección se cierren las demás para concentrarme en su contenido.
- **Fuera de Alcance (Out of Scope):**
  - Cambios visuales o funcionales en el panel administrativo.
  - Cambios visuales o funcionales en las páginas de detalle `/transparencia/[code]`.
  - Búsqueda, filtros o paginación dentro del acordeón.
  - Estado expandido persistido en la URL, almacenamiento local o recarga de página.
  - Animaciones automáticas o movimiento no solicitado.
  - Nuevos contenidos, cambios al modelo de datos o reglas de publicación.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Todas las secciones se muestran contraídas en orden de posición; cada encabezado muestra el número y nombre de la sección. No hay cuadrícula ni tarjetas.
  - **Cargando:** Renderizado en servidor; no existe carga diferida al expandir porque los ítems llegan con la página.
  - **Éxito:** Al activar un encabezado contraído se expande su panel y se contraen las demás secciones. Al activar el encabezado de la sección abierta se contrae y todas quedan cerradas. El panel expandido muestra descripción, conteo de ítems, listado de todos los ítems publicados y el enlace “Ver sección”.
  - **Sin Datos (Empty):** Una sección sin ítems publicados muestra un mensaje de sección sin ítems dentro de su panel. Una sección marcada como no aplica muestra “No aplica” y su justificación en lugar del listado.
  - **Error:** Se conserva el estado de error actual de la página con el mensaje de reintento.
- **Accesibilidad:**
  - Cada encabezado de sección es un control activable por teclado con Enter y Espacio, con foco visible.
  - El control expone `aria-expanded` y `aria-controls`; el panel está asociado al control que lo abre.
  - El contenido de un panel contraído no es visible, no es enfocable y no se anuncia.
  - La jerarquía de encabezados conserva un único `h1` y las secciones como `h2`.
  - Se respeta `prefers-reduced-motion`: sin transiciones obligatorias.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Secciones:** Las diez secciones obligatorias ordenadas por posición. Cada una incluye identificador, código, nombre, descripción, posición, indicador de no aplica, justificación, conteo de ítems e ítems publicados.
  - **Ítems de sección:** Todos los ítems visibles y publicados de la sección, ordenados por fecha de publicación más reciente y, si no existe, por fecha de creación más reciente. Se excluyen borradores, contenido programado a futuro, documentos eliminados y medios no públicos.
  - **Ítem:** Título, URL del contenido, tipo, fecha de publicación y resumen opcional.
- **Respuestas Esperadas:** La página pública recibe cada sección con su listado completo de ítems publicados. La respuesta administrativa de listado de secciones conserva el resumen actual.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE presentar las secciones de Transparencia de `/transparencia` como un acordeón vertical, sin cuadrícula de tarjetas.
- **RF-02:** EL SISTEMA DEBE ordenar las secciones del acordeón por su posición obligatoria.
- **RF-10:** EL SISTEMA DEBE exponer cada encabezado del acordeón como un control con `aria-expanded` y `aria-controls` asociado a su panel.
- **RF-11:** MIENTRAS un panel esté contraído, EL SISTEMA DEBE ocultar su contenido y excluirlo de la navegación por teclado.

### Disparados por Eventos (Event-driven)

- **RF-03:** CUANDO el usuario activa el encabezado de una sección contraída, EL SISTEMA DEBE expandir esa sección y contraer cualquier otra sección expandida.
- **RF-04:** CUANDO el usuario activa el encabezado de la sección expandida, EL SISTEMA DEBE contraerla y dejar todas las secciones contraídas.
- **RF-05:** CUANDO se expande una sección, EL SISTEMA DEBE mostrar todos sus ítems publicados ordenados del más reciente al más antiguo.
- **RF-06:** CUANDO se expande una sección, EL SISTEMA DEBE mostrar un enlace “Ver sección” que navega a `/transparencia/[code]`.
- **RF-07:** CUANDO se muestra un ítem, EL SISTEMA DEBE enlazarlo a su contenido publicado.
- **RF-12:** CUANDO el usuario enfoca o activa un encabezado con el teclado, EL SISTEMA DEBE mostrar foco visible y responder a Enter y Espacio.

### Basados en Estado (State-driven)

- **RF-08:** MIENTRAS una sección no tenga ítems publicados, EL SISTEMA DEBE mostrar un mensaje de sección sin ítems dentro de su panel.
- **RF-09:** MIENTRAS una sección esté marcada como no aplica, EL SISTEMA DEBE mostrar “No aplica” y su justificación en lugar del listado de ítems.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-13:** SI la carga inicial de Transparencia falla, ENTONCES EL SISTEMA DEBE conservar el estado de error actual con la opción de reintentar.
- **RF-14:** SI un contenido no es visible para el público, ENTONCES EL SISTEMA DEBE excluirlo del listado del acordeón.

### Funciones Opcionales / Condicionales

- **RF-15:** DONDE una sección tenga descripción, EL SISTEMA DEBE mostrarla dentro del panel expandido.

## 6. Criterios de Aceptación

- [x] `/transparencia` muestra las diez secciones como acordeón y no como tarjetas.
- [x] Al cargar la página todas las secciones están contraídas.
- [x] Al expandir una sección se contraen las demás y solo una queda abierta.
- [x] Al activar la sección abierta se cierra y todas quedan contraídas.
- [x] Al expandir una sección se muestran todos sus ítems publicados, sin borradores, programados, eliminados ni medios privados, ordenados del más reciente al más antiguo.
- [x] Cada ítem enlaza a su contenido y el panel incluye el enlace “Ver sección” a `/transparencia/[code]`.
- [x] Una sección vacía muestra el mensaje correspondiente y una sección no aplica muestra su justificación.
- [x] El acordeón funciona con teclado y lector de pantalla, con `aria-expanded` y `aria-controls` correctos y sin violaciones de accesibilidad.
- [x] El listado administrativo de secciones conserva su contrato resumido.
- [x] Pasan lint, typecheck, pruebas, build y validación OpenAPI.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: solo portal público `/transparencia`; todos los ítems de la sección al expandir; inicio todo contraído; clic en la sección abierta permite cerrar todas; se conserva el enlace “Ver sección” dentro del panel abierto.
