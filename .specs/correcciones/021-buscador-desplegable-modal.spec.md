# Spec: 021 — Buscador desplegable desde el header del portal

## 1. Contexto y Objetivo

El campo de búsqueda del header del portal público navega de inmediato a `/buscar`. El objetivo es que al activarlo se despliegue desde la parte superior un panel modal con todos los campos y filtros de búsqueda, y que la búsqueda, sus resultados, facetas y paginación ocurran dentro del mismo panel sin cambiar de ruta ni modificar la URL. La navegación solo ocurre cuando el usuario elige un resultado para ver su detalle.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero abrir un panel de búsqueda desde el header, configurar filtros y ver los resultados paginados dentro del mismo panel para buscar sin abandonar la página.
- **Historia Secundaria:** Como visitante quiero que al cerrar y reabrir el panel en la misma página se conserven mis últimos filtros y resultados para continuar mi consulta.
- **Fuera de Alcance (Out of Scope):**
  - Cambios a la página `/buscar`, que se conserva disponible sin cambios.
  - Cambios a la API, contratos, reglas de búsqueda o facetas.
  - Modificar la URL durante la búsqueda, paginación o cierre del panel.
  - Filtro `category`.
  - Búsqueda instantánea, autocompletado o sugerencias.
  - Persistencia entre recargas, sesiones o distintas páginas.
  - Cambios al panel administrativo.
  - Nuevas rutas del portal.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El header muestra el campo “Buscar en el portal”. Si la URL actual contiene `q`, el campo muestra ese término; si no, muestra el placeholder. Al activar el campo se abre un panel modal deslizándose desde arriba con fondo oscurecido. Si la URL trae parámetros de búsqueda, los campos se prellenan; no se ejecuta ninguna búsqueda automáticamente.
  - **Campos del panel:** Texto (`q`), Tipo (`type`), Sección (`section`), Año (`year`), Desde (`from`) y Hasta (`to`), más botones “Buscar”, “Limpiar búsqueda” y “Cerrar”.
  - **Opciones de Tipo y Sección:** Antes de la primera búsqueda cada select solo muestra su opción por defecto (“Todos” / “Todas”), salvo el valor prellenado desde la URL. Después de una respuesta, los selects incorporan las facetas devueltas con su conteo, conservando el valor seleccionado.
  - **Sin búsqueda aún:** El área de resultados muestra el aviso “Escribe al menos dos caracteres o aplica un filtro para buscar.”
  - **Cargando:** El panel permanece abierto, conserva los filtros y muestra un indicador de carga en el área de resultados anunciado con `aria-live`. Se evita enviar solicitudes duplicadas mientras hay una carga activa.
  - **Éxito:** El área de resultados muestra el total y una lista de tarjetas equivalente a `/buscar`: tipo, sección, fecha, título enlazado, resumen y fragmento resaltado con `<mark>`. Si hay más de una página, muestra paginación dentro del panel. La URL no cambia.
  - **Sin Datos (Empty):** El panel muestra “No se encontraron resultados” y mantiene disponible el botón “Limpiar búsqueda” del formulario.
  - **Error:** Si la consulta falla, el panel muestra una alerta de error, conserva los filtros y permite reintentar con “Buscar”; no navega ni cierra el panel.
- **Comportamiento de cierre y sesión:**
  - El panel se cierra con el botón X, Escape o clic en el fondo, sin navegar, y devuelve el foco al campo de búsqueda del header.
  - El botón “Limpiar búsqueda” limpia todos los campos, resultados, facetas, errores y paginación sin cerrar el panel ni navegar, y devuelve el foco al campo Texto.
  - Si se cierra después de buscar y se reabre en la misma página, se conservan los filtros, resultados y página actual sin repetir la solicitud.
  - Al cambiar de página del portal, el estado de búsqueda del modal se reinicia y vuelve a prellenarse solo con los parámetros de la nueva URL, si existen.
  - Al hacer clic en un resultado, se navega a su detalle y el panel se cierra.
- **Accesibilidad:**
  - Diálogo modal con nombre accesible, foco inicial en el campo Texto y foco atrapado mientras está abierto.
  - El disparador expone `aria-haspopup="dialog"` y `aria-expanded`.
  - Conteo de resultados, carga, vacío y errores se anuncian con `aria-live` o `role="alert"`.
  - El body bloquea el scroll mientras el panel está abierto.
  - Se respeta `prefers-reduced-motion`: si está activo, el panel aparece sin animación de deslizamiento.
  - En pantallas estrechas el panel ocupa el ancho completo, limita su altura al viewport y usa scroll interno.
  - Todos los controles conservan foco visible y navegación por teclado.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Texto (`q`):** Opcional. Se recorta; máximo 200 caracteres; mínimo 2 caracteres cuando no hay ningún filtro aplicado.
  - **Tipo (`type`):** Opcional. Valor único del contrato de tipos de búsqueda; sin selección equivale a “Todos”.
  - **Sección (`section`):** Opcional. Código de sección; sin selección equivale a “Todas”.
  - **Año (`year`):** Opcional. Entero entre 1900 y 2100.
  - **Desde (`from`) y Hasta (`to`):** Opcionales. Fechas ISO válidas; `from` no puede ser posterior a `to`.
  - **Vacíos:** Los campos vacíos no se envían en la consulta.
- **Respuestas Esperadas:**
  - La consulta usa el contrato actual de búsqueda: elementos con título, resumen, URL, tipo, sección, fecha y resaltado; facetas de tipo, sección, categoría y año; metadatos de paginación.
  - La consulta incluye página y tamaño de página; cambiar de página conserva los filtros aplicados.
  - La URL del navegador no se modifica en ninguna operación del panel.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar el campo de búsqueda del header en todas las páginas públicas.
- **RF-02:** EL SISTEMA DEBE mantener la ruta y la URL sin cambios al abrir el panel, buscar, paginar o cerrar.
- **RF-03:** EL SISTEMA DEBE incluir en el panel los campos texto, tipo, sección, año, desde y hasta.

### Disparados por Eventos (Event-driven)

- **RF-04:** CUANDO el usuario activa el campo de búsqueda del header, EL SISTEMA DEBE abrir el panel modal deslizándose desde arriba sin navegar.
- **RF-05:** CUANDO el panel se abre por primera vez en una URL con parámetros de búsqueda, EL SISTEMA DEBE prellenar los campos con esos valores sin ejecutar búsqueda automática.
- **RF-06:** CUANDO el usuario activa “Buscar” o pulsa Enter con datos válidos, EL SISTEMA DEBE consultar el servicio de búsqueda y permanecer en la ruta actual.
- **RF-07:** CUANDO la búsqueda finaliza con resultados, EL SISTEMA DEBE mostrar total, tarjetas de resultados y paginación dentro del panel.
- **RF-08:** CUANDO la búsqueda finaliza, EL SISTEMA DEBE actualizar las opciones de Tipo y Sección con las facetas recibidas conservando la selección actual.
- **RF-09:** CUANDO el usuario cambia de página en la paginación del panel, EL SISTEMA DEBE consultar esa página con los filtros actuales y mantener el panel abierto.
- **RF-10:** CUANDO el usuario hace clic en un resultado, EL SISTEMA DEBE cerrar el panel y navegar al detalle del contenido.
- **RF-11:** CUANDO el usuario pulsa “Cerrar”, Escape o hace clic en el fondo, EL SISTEMA DEBE cerrar el panel sin navegar y devolver el foco al campo del header.
- **RF-12:** CUANDO el usuario reabre el panel en la misma página tras una búsqueda, EL SISTEMA DEBE mostrar los últimos filtros, resultados y página sin repetir la solicitud.
- **RF-26:** CUANDO el usuario pulsa “Limpiar búsqueda”, EL SISTEMA DEBE limpiar todos los campos, resultados, facetas, errores y paginación sin cerrar el panel ni navegar y devolver el foco al campo Texto.

### Basados en Estado (State-driven)

- **RF-13:** MIENTRAS el panel está abierto, EL SISTEMA DEBE bloquear el scroll del documento y mantener el foco dentro del panel.
- **RF-14:** MIENTRAS la URL actual contiene `q`, EL SISTEMA DEBE mostrar ese término en el campo de búsqueda del header.
- **RF-15:** MIENTRAS no exista una búsqueda previa, EL SISTEMA DEBE mostrar en Tipo solo “Todos” y en Sección solo “Todas”, además del valor prellenado desde la URL si existe.
- **RF-16:** MIENTRAS el usuario edita los campos, EL SISTEMA DEBE permanecer en la ruta actual y no ejecutar búsquedas.
- **RF-17:** MIENTRAS una búsqueda está en curso, EL SISTEMA DEBE mostrar el estado de carga y evitar solicitudes duplicadas.
- **RF-18:** MIENTRAS la ruta cambie, EL SISTEMA DEBE reiniciar el estado de búsqueda del modal y prellenarlo con los parámetros de la nueva URL.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-19:** SI el texto y todos los filtros están vacíos al buscar, ENTONCES EL SISTEMA DEBE mostrar el mensaje de que se requiere al menos dos caracteres o un filtro y no ejecutar la solicitud.
- **RF-20:** SI el texto tiene un solo carácter y no hay filtros, ENTONCES EL SISTEMA DEBE mostrar el mensaje de mínimo dos caracteres y no ejecutar la solicitud.
- **RF-21:** SI `from` es posterior a `to`, ENTONCES EL SISTEMA DEBE mostrar el mensaje de rango de fechas inválido y no ejecutar la solicitud.
- **RF-22:** SI la búsqueda no devuelve resultados, ENTONCES EL SISTEMA DEBE mostrar el estado vacío dentro del panel.
- **RF-23:** SI la consulta de búsqueda falla, ENTONCES EL SISTEMA DEBE mostrar la alerta de error dentro del panel conservando filtros y ruta, con opción de reintentar.

### Funciones Opcionales / Condicionales

- **RF-24:** DONDE `prefers-reduced-motion` esté activo, EL SISTEMA DEBE abrir y cerrar el panel sin animación de deslizamiento.
- **RF-25:** DONDE el viewport sea estrecho, EL SISTEMA DEBE mostrar el panel a ancho completo con altura máxima y scroll interno.

## 6. Criterios de Aceptación

- [x] Al hacer clic en el campo del header se abre un panel desde arriba sin cambiar la URL.
- [x] El panel contiene texto, tipo, sección, año, desde, hasta, “Buscar”, “Limpiar búsqueda” y “Cerrar”.
- [x] “Limpiar búsqueda” limpia campos, resultados, facetas y errores sin cerrar el panel ni cambiar la URL, y devuelve el foco a Texto.
- [x] Antes de buscar, Tipo solo muestra “Todos” y Sección solo “Todas”, salvo valores presentes en la URL.
- [x] Completar filtros válidos y pulsar “Buscar” muestra total, tarjetas y paginación dentro del panel sin cambiar la URL.
- [x] Pulsar Enter ejecuta la misma búsqueda que “Buscar”.
- [x] Los selects de Tipo y Sección incorporan facetas con conteo tras la respuesta.
- [x] Paginar dentro del panel conserva filtros, panel abierto y URL intacta.
- [x] Buscar sin texto ni filtros, con un solo carácter sin filtros o con `from > to` muestra el error y no ejecuta la solicitud.
- [x] Una búsqueda sin coincidencias muestra el estado vacío dentro del panel.
- [x] Un fallo del servicio muestra alerta de error dentro del panel y permite reintentar.
- [x] Al hacer clic en un resultado se navega a su detalle y se cierra el panel.
- [x] X, Escape y clic en el fondo cierran sin navegar y devuelven el foco al campo del header.
- [x] Cerrar y reabrir en la misma página conserva filtros, resultados y página; cambiar de página del portal reinicia el estado.
- [x] Al abrir desde `/buscar?q=informe&type=news` los campos se prellenan y el header muestra `informe`, sin búsqueda automática.
- [x] El panel gestiona foco, teclado, anuncios ARIA, bloqueo de scroll y `prefers-reduced-motion`.
- [x] Pasan lint, typecheck, pruebas unitarias, E2E y build.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario: todo ocurre en el modal sin navegar ni cambiar la URL, resultados con tarjetas y paginación interna, facetas tras buscar, enlaces de resultado navegan al detalle, botón adicional “Limpiar búsqueda” dentro del formulario, `/buscar` se conserva sin cambios y la última búsqueda se conserva al reabrir en la misma página.
