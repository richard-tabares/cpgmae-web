# Spec: 024 — Búsqueda general desde las páginas de Transparencia

## 1. Contexto y Objetivo

La página general `/transparencia` no ofrece un apartado de búsqueda y las páginas de detalle `/transparencia/[code]` solo presentan un enlace a `/buscar?section=[code]`, lo que restringe la consulta a una sección. El objetivo es que tanto `/transparencia` como cada `/transparencia/[code]` cuenten con un disparador visible en el contenido que abra el mismo modal de búsqueda general del sitio, sin preseleccionar ni forzar filtros, para buscar en todo el portal sin abandonar la página.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero abrir la búsqueda general desde `/transparencia` y desde cualquier sección de Transparencia para buscar en todo el portal sin salir de la página.
- **Historia Secundaria:** Como visitante quiero que al abrir la búsqueda desde Transparencia encuentre los mismos campos, filtros, facetas, resultados y paginación que en la búsqueda general, iniciando con todos los filtros vacíos.
- **Fuera de Alcance (Out of Scope):**
  - Cambios a la API, contratos, reglas de búsqueda, facetas o backend.
  - Filtrado automático por Transparencia o por el código de una sección.
  - Cambios a la página `/buscar`.
  - Cambios al comportamiento del buscador del header o su prellenado desde la URL.
  - Búsqueda instantánea, autocompletado o sugerencias.
  - Nuevos campos o filtros distintos a los de la búsqueda general.
  - Persistencia de la búsqueda en la URL o entre recargas.
  - Cambios al panel administrativo.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** `/transparencia` muestra un apartado de búsqueda visible dentro del contenido de la página. Cada `/transparencia/[code]` muestra un control visible de búsqueda general en el contenido de la página, incluso cuando la sección no tiene ítems o está marcada como no aplica. Al activar cualquiera de estos controles se abre el modal general deslizándose desde arriba.
  - **Campos del panel:** Texto (`q`), Tipo (`type`), Sección (`section`), Año (`year`), Desde (`from`) y Hasta (`to`), más botones “Buscar”, “Limpiar búsqueda” y “Cerrar”.
  - **Estado inicial del modal:** Al abrirse desde Transparencia, Texto está vacío, Tipo muestra “Todos”, Sección muestra “Todas”, Año está vacío y Desde/Hasta están vacíos. No se ejecuta ninguna búsqueda automáticamente. No se aplica ningún filtro por Transparencia ni por sección.
  - **Cargando:** El panel permanece abierto, conserva los filtros y muestra el indicador de carga del buscador general en el área de resultados.
  - **Éxito:** El área de resultados muestra total, tarjetas con tipo, sección, fecha, título enlazado, resumen y resaltado, además de paginación cuando hay más de una página. Los resultados pueden pertenecer a cualquier sección del portal.
  - **Sin Datos (Empty):** El panel muestra el estado vacío del buscador general y mantiene disponible “Limpiar búsqueda”.
  - **Error:** El panel muestra la alerta de error del buscador general, conserva los filtros y permite reintentar con “Buscar”.
- **Comportamiento de cierre y sesión:**
  - El panel se cierra con la X, Escape o clic en el fondo sin navegar y devuelve el foco al control que lo abrió.
  - “Limpiar búsqueda” limpia campos, resultados, facetas, errores y paginación sin cerrar el panel ni navegar, y devuelve el foco al campo Texto.
  - Si se cierra después de buscar y se reabre en la misma página desde el mismo control, se conservan filtros, resultados y página actual sin repetir la solicitud.
  - Al cambiar de ruta dentro de Transparencia, el estado de búsqueda se reinicia y el modal vuelve a abrirse con todos los filtros vacíos.
  - Al hacer clic en un resultado, se navega a su detalle y el panel se cierra.
- **Accesibilidad:**
  - El control de búsqueda de Transparencia es activable por teclado, tiene foco visible y expone `aria-haspopup="dialog"` y `aria-expanded`.
  - El diálogo modal conserva nombre accesible, foco inicial en Texto, foco atrapado, bloqueo de scroll del documento, cierre con Escape y retorno de foco al control que lo abrió.
  - Conteo de resultados, carga, vacío y errores se anuncian con `aria-live` o `role="alert"`.
  - Se respeta `prefers-reduced-motion`.
  - En pantallas estrechas el panel ocupa el ancho completo, limita su altura al viewport y usa scroll interno.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Texto (`q`):** Opcional. Se recorta; máximo 200 caracteres; mínimo 2 caracteres cuando no hay ningún filtro aplicado.
  - **Tipo (`type`):** Opcional. Valor único del contrato de tipos de búsqueda; sin selección equivale a “Todos”.
  - **Sección (`section`):** Opcional. Inicia vacío y equivale a “Todas”; no se preselecciona ninguna sección.
  - **Año (`year`):** Opcional. Entero entre 1900 y 2100.
  - **Desde (`from`) y Hasta (`to`):** Opcionales. Fechas ISO válidas; `from` no puede ser posterior a `to`.
  - **Vacíos:** Los campos vacíos no se envían en la consulta.
- **Respuestas Esperadas:**
  - Se reutiliza el contrato actual de búsqueda general: elementos con título, resumen, URL, tipo, sección, fecha y resaltado; facetas de tipo, sección, categoría y año; metadatos de paginación.
  - La consulta enviada desde los controles de Transparencia no incluye un filtro de sección forzado por el código de la página.
  - La URL del navegador no se modifica al abrir, buscar, paginar ni cerrar el panel.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar un control visible de acceso a la búsqueda general dentro del contenido de `/transparencia` y de cada `/transparencia/[code]`.
- **RF-02:** EL SISTEMA DEBE abrir el mismo modal de búsqueda general del sitio desde los controles de búsqueda de Transparencia.
- **RF-03:** EL SISTEMA DEBE mantener la ruta y la URL sin cambios al abrir el panel, buscar, paginar o cerrar desde Transparencia.
- **RF-04:** EL SISTEMA DEBE iniciar la búsqueda desde Transparencia sin preseleccionar ni forzar filtros de Transparencia o de sección.

### Disparados por Eventos (Event-driven)

- **RF-05:** CUANDO el usuario activa el control de búsqueda en `/transparencia` o en `/transparencia/[code]`, EL SISTEMA DEBE abrir el modal general deslizándose desde arriba sin navegar.
- **RF-06:** CUANDO el modal se abre por primera vez desde un control de Transparencia, EL SISTEMA DEBE mostrar Texto, Año, Desde y Hasta vacíos, Tipo en “Todos” y Sección en “Todas”, sin ejecutar búsqueda automática.
- **RF-07:** CUANDO el usuario activa “Buscar” o pulsa Enter con datos válidos, EL SISTEMA DEBE consultar la búsqueda general del sitio y permanecer en la ruta actual.
- **RF-08:** CUANDO la búsqueda finaliza con resultados, EL SISTEMA DEBE mostrar total, tarjetas de resultados y paginación dentro del panel.
- **RF-09:** CUANDO la búsqueda finaliza, EL SISTEMA DEBE actualizar las opciones de Tipo y Sección con las facetas recibidas conservando la selección actual.
- **RF-10:** CUANDO el usuario cambia de página en la paginación del panel, EL SISTEMA DEBE consultar esa página con los filtros actuales y mantener el panel abierto.
- **RF-11:** CUANDO el usuario hace clic en un resultado, EL SISTEMA DEBE cerrar el panel y navegar al detalle del contenido.
- **RF-12:** CUANDO el usuario pulsa “Cerrar”, Escape o hace clic en el fondo, EL SISTEMA DEBE cerrar el panel sin navegar y devolver el foco al control de Transparencia que lo abrió.
- **RF-13:** CUANDO el usuario reabre el panel en la misma página tras una búsqueda, EL SISTEMA DEBE mostrar los últimos filtros, resultados y página sin repetir la solicitud.
- **RF-14:** CUANDO el usuario pulsa “Limpiar búsqueda”, EL SISTEMA DEBE limpiar todos los campos, resultados, facetas, errores y paginación sin cerrar el panel ni navegar y devolver el foco al campo Texto.
- **RF-15:** CUANDO la ruta cambia entre páginas de Transparencia, EL SISTEMA DEBE reiniciar el estado de búsqueda y abrir el modal nuevamente con todos los filtros vacíos.

### Basados en Estado (State-driven)

- **RF-16:** MIENTRAS el panel está abierto, EL SISTEMA DEBE bloquear el scroll del documento y mantener el foco dentro del panel.
- **RF-17:** MIENTRAS no exista una búsqueda previa en la sesión actual, EL SISTEMA DEBE mostrar en Tipo solo “Todos” y en Sección solo “Todas”.
- **RF-18:** MIENTRAS el usuario edita los campos, EL SISTEMA DEBE permanecer en la ruta actual y no ejecutar búsquedas.
- **RF-19:** MIENTRAS una búsqueda está en curso, EL SISTEMA DEBE mostrar el estado de carga y evitar solicitudes duplicadas.
- **RF-20:** MIENTRAS la sección de Transparencia esté vacía o marcada como no aplica, EL SISTEMA DEBE mantener disponible el control de búsqueda general en la página.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-21:** SI el texto y todos los filtros están vacíos al buscar, ENTONCES EL SISTEMA DEBE mostrar el mensaje de que se requiere al menos dos caracteres o un filtro y no ejecutar la solicitud.
- **RF-22:** SI el texto tiene un solo carácter y no hay filtros, ENTONCES EL SISTEMA DEBE mostrar el mensaje de mínimo dos caracteres y no ejecutar la solicitud.
- **RF-23:** SI `from` es posterior a `to`, ENTONCES EL SISTEMA DEBE mostrar el mensaje de rango de fechas inválido y no ejecutar la solicitud.
- **RF-24:** SI la búsqueda no devuelve resultados, ENTONCES EL SISTEMA DEBE mostrar el estado vacío dentro del panel.
- **RF-25:** SI la consulta de búsqueda falla, ENTONCES EL SISTEMA DEBE mostrar la alerta de error dentro del panel conservando filtros y ruta, con opción de reintentar.
- **RF-26:** SI la carga inicial de datos de Transparencia falla, ENTONCES EL SISTEMA DEBE conservar el estado de error actual de la página y mantener disponible el control de búsqueda general.

### Funciones Opcionales / Condicionales

- **RF-27:** DONDE `prefers-reduced-motion` esté activo, EL SISTEMA DEBE abrir y cerrar el panel sin animación de deslizamiento.
- **RF-28:** DONDE el viewport sea estrecho, EL SISTEMA DEBE mostrar el panel a ancho completo con altura máxima y scroll interno.

## 6. Criterios de Aceptación

- [x] `/transparencia` muestra un apartado visible de búsqueda en el contenido de la página.
- [x] Cada `/transparencia/[code]` muestra un control visible de búsqueda general, incluso en secciones vacías o no aplica.
- [x] Al activar el control de Transparencia se abre el modal general desde arriba sin cambiar la URL.
- [x] Al abrir el modal desde Transparencia, Texto, Año, Desde y Hasta están vacíos, Tipo en “Todos” y Sección en “Todas”.
- [x] La búsqueda desde Transparencia consulta todo el sitio sin incluir un filtro de sección forzado.
- [x] Los seis campos, validaciones, facetas, resultados, resaltado, paginación, estados vacío/error y “Limpiar búsqueda” funcionan igual que en la búsqueda general.
- [x] Al hacer clic en un resultado se navega a su detalle y se cierra el panel.
- [x] X, Escape y clic en el fondo cierran sin navegar y devuelven el foco al control de Transparencia que abrió el panel.
- [x] Cerrar y reabrir en la misma página conserva filtros, resultados y página; cambiar de ruta reinicia la sesión con filtros vacíos.
- [x] Se mantienen sin cambios la API, los contratos, `/buscar` y el comportamiento del buscador del header.
- [x] El panel cumple accesibilidad (foco, teclado, ARIA, reducción de movimiento, responsive) y no introduce violaciones axe.
- [x] Pasan lint, typecheck, pruebas unitarias, E2E, accesibilidad y build.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario: el apartado es un botón que abre el modal general; no se preselecciona ningún filtro; la búsqueda general cubre todo el sitio sin filtro; en `/transparencia/[code]` el filtro de sección inicia vacío y la búsqueda sigue siendo general.
