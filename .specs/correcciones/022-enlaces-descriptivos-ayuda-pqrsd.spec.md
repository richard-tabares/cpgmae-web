# Spec: 022 — Enlaces descriptivos y ayuda de tipologías PQRSD

## 1. Contexto y Objetivo

La auditoría de accesibilidad del portal detectó enlaces con textos genéricos o repetidos (“Leer más”, “Ver todas”, “Ver más”, “Ver todos” y “Red social”) que no permiten identificar su destino fuera de contexto, incumpliendo el criterio CC26 de la Resolución 1519 de 2020. Además, el formulario PQRSD no incluye la ayuda con ejemplos para distinguir cada tipología, exigida en el numeral 2.4.3 del Anexo 2. El objetivo es corregir únicamente estos dos puntos sin modificar el resto de hallazgos de la auditoría: la ayuda PQRSD se muestra mediante un icono junto al campo, visible al pasar el mouse o enfocarlo.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero que los enlaces del portal tengan nombres que identifiquen su destino para saber a dónde llevan antes de activarlos.
- **Historia Secundaria:** Como ciudadano quiero consultar una ayuda con ejemplos de cada tipología PQRSD para elegir correctamente el tipo de solicitud que voy a radicar.
- **Fuera de Alcance (Out of Scope):**
  - Títulos de página con nombre del sitio (`title.template`).
  - `h1` en páginas sin contenido o en estados vacíos.
  - Textos alternativos de portadas de noticias, eventos y galerías.
  - Completar el mapa del sitio HTML.
  - Activar la barra superior GOV.CO.
  - Control de accesibilidad de PDFs, hojas de cálculo y presentaciones.
  - Contenido de políticas vacías o en preparación.
  - Subtítulos, audiodescripción, transcripción o lengua de señas para multimedia.
  - Validación de `alt` y estructura en contenido enriquecido.
  - Ampliación de la cobertura de pruebas axe o auditorías manuales de zoom/lector de pantalla.
  - Cambios a la API, contratos, base de datos, panel administrativo o reglas de negocio de PQRSD.
  - Nuevas tipologías PQRSD, cambios a validaciones, adjuntos o campos del formulario.
  - Cambios visuales al diseño general fuera de los textos de enlaces y la nueva sección de ayuda.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Los enlaces de tarjetas conservan el texto visible “Leer más”, pero su nombre accesible incluye el título del contenido. Los enlaces de las secciones de la portada muestran textos descriptivos completos: “Ver todas las noticias”, “Ver todos los proyectos y convenios”, “Ver todos los datos abiertos” y “Ver todas las actividades”. Los enlaces de redes sociales muestran el nombre de la red social o su dominio en lugar de “Red social”.
  - **Cargando:** Sin cambios; los enlaces no tienen estado de carga propio.
  - **Éxito:** Al activar cualquier enlace, la navegación conserva la URL y el comportamiento actual.
  - **Sin Datos (Empty):** Si no hay enlaces de redes sociales configurados, no se muestra la lista de redes. Si no hay contenido, se conservan los estados vacíos actuales.
  - **Error:** Si una URL de red social no es válida, el enlace muestra una etiqueta alternativa comprensible en lugar de romper la página.
- **Ayuda de tipologías PQRSD:**
  - En `/pqrsd`, a la derecha del título del campo “Tipo de PQRSD”, se muestra un icono de ayuda con nombre accesible “Ayuda para elegir el tipo de PQRSD”.
  - La ayuda está oculta por defecto y se muestra en un panel flotante cuando el usuario pasa el mouse sobre el icono.
  - El panel también se muestra al enfocar el icono con teclado o al tocarlo en dispositivos táctiles, y se oculta al salir con el mouse, al perder el foco o al pulsar Escape.
  - El panel incluye una frase introductoria y una lista con las seis tipologías existentes: Petición, Queja, Reclamo, Solicitud de información, Denuncia y Sugerencia o propuesta.
  - Cada tipología muestra su nombre y un ejemplo breve que permite distinguirla de las demás.
  - El campo “Tipo de PQRSD” incluye una descripción que remite al icono de ayuda.
  - La ayuda no reemplaza la selección obligatoria del tipo ni modifica el comportamiento del formulario.
- **Accesibilidad:**
  - El enlace “Leer más” de cada tarjeta expone un nombre accesible del tipo “Leer más sobre `<título>`”.
  - Los enlaces de redes sociales tienen nombres accesibles distintos que identifican la red o el dominio de destino.
  - El icono de ayuda es un botón con `aria-expanded`, `aria-controls` y nombre accesible.
  - El panel de ayuda es un bloque semántico con encabezado asociado y lista descriptiva; cuando está oculto no se renderiza.
  - Todos los enlaces y controles conservan foco visible y navegación por teclado.
  - Los textos de ayuda son legibles por lector de pantalla cuando el panel está visible.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Título de contenido en tarjetas:** Obligatorio. Se usa para formar el nombre accesible del enlace “Leer más”.
  - **URLs de redes sociales:** Se conservan las URLs configuradas actualmente. La etiqueta se deriva del dominio cuando no existe un nombre configurado.
  - **Redes sociales duplicadas:** Si dos URLs comparten la misma red, sus nombres accesibles deben incluir información adicional del destino para distinguirlas.
  - **Tipologías PQRSD:** Se conservan exactamente las seis tipologías actuales y sus valores. Cada una debe tener un ejemplo asociado no vacío.
  - **Sin cambios en datos persistidos:** No se agregan campos, contratos ni migraciones.
- **Respuestas Esperadas:** Sin cambios en las respuestas de API ni en el payload de radicación PQRSD.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar un icono de ayuda a la derecha del título del campo Tipo de PQRSD con ejemplos disponibles para cada tipología.
- **RF-02:** EL SISTEMA DEBE incluir en el nombre accesible del enlace “Leer más” de cada tarjeta el título del contenido al que apunta.
- **RF-03:** EL SISTEMA DEBE usar textos descriptivos visibles en los enlaces de secciones de la portada en lugar de “Ver todas”, “Ver más” o “Ver todos”.
- **RF-04:** EL SISTEMA DEBE asignar a cada enlace de red social un nombre que identifique la red o el dominio de destino.
- **RF-05:** EL SISTEMA DEBE conservar las URLs y el comportamiento de navegación existentes de todos los enlaces.

### Disparados por Eventos (Event-driven)

- **RF-06:** CUANDO el ciudadano pasa el mouse sobre el icono de ayuda, EL SISTEMA DEBE mostrar el panel con las seis tipologías y sus ejemplos.
- **RF-07:** CUANDO el ciudadano activa un enlace de tarjeta, sección o red social, EL SISTEMA DEBE navegar al mismo destino que antes de la corrección.

### Basados en Estado (State-driven)

- **RF-08:** MIENTRAS el usuario no haya pasado el mouse, enfocado o tocado el icono de ayuda, EL SISTEMA DEBE mantener oculto el panel de ayuda de tipologías.
- **RF-09:** MIENTRAS existan varios enlaces de redes sociales, EL SISTEMA DEBE mostrar nombres accesibles distintos para cada uno.
- **RF-10:** MIENTRAS una URL de red social tenga un dominio conocido, EL SISTEMA DEBE mostrar el nombre de la red como texto del enlace.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-11:** SI una URL de red social no es válida, ENTONCES EL SISTEMA DEBE mostrar una etiqueta alternativa comprensible sin afectar el resto del footer.
- **RF-12:** SI el título de una tarjeta está vacío, ENTONCES EL SISTEMA DEBE conservar el texto “Leer más” como nombre accesible de respaldo.

### Funciones Opcionales / Condicionales

- **RF-13:** DONDE dos enlaces de redes sociales tengan el mismo nombre de red, EL SISTEMA DEBE incluir en su nombre accesible el dominio o la ruta para distinguirlos.
- **RF-14:** DONDE el contenido de ayuda se muestre en pantallas estrechas, EL SISTEMA DEBE conservar su legibilidad, orden de lectura y permanecer dentro del viewport.

## 6. Criterios de Aceptación

- [x] Las tarjetas de contenido conservan el texto visible “Leer más” y exponen el nombre accesible “Leer más sobre `<título>`”.
- [x] La portada muestra los enlaces “Ver todas las noticias”, “Ver todos los proyectos y convenios”, “Ver todos los datos abiertos” y “Ver todas las actividades”.
- [x] Los enlaces de redes sociales no muestran el texto genérico “Red social” cuando puede identificarse la red o el dominio.
- [x] Los enlaces de redes sociales con destinos distintos tienen nombres accesibles distintos.
- [x] Una URL de red social inválida no rompe el renderizado del footer.
- [x] `/pqrsd` muestra un icono de ayuda a la derecha del título del campo “Tipo de PQRSD” y el panel permanece oculto por defecto.
- [x] El panel de ayuda tiene un ancho de `28rem` como máximo y se ajusta al viewport en pantallas estrechas.
- [x] Al pasar el mouse sobre el icono se muestra la ayuda con ejemplos para Petición, Queja, Reclamo, Solicitud de información, Denuncia y Sugerencia o propuesta; al salir se oculta.
- [x] Al enfocar el icono con teclado o tocarlo en pantalla táctil se muestra la ayuda, y al salir o pulsar Escape se oculta.
- [x] El campo “Tipo de PQRSD” conserva sus opciones, validación y comportamiento de envío.
- [x] La ayuda es accesible por teclado y lector de pantalla cuando está visible.
- [x] No se modifican las URLs de destino ni el comportamiento de navegación.
- [x] Pasan lint, typecheck, pruebas unitarias, build y pruebas E2E de accesibilidad.
- [x] No se modifican los demás hallazgos de la auditoría.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Supuestos definidos para esta iteración: los enlaces de portada cambian su texto visible; las tarjetas mantienen “Leer más” visible con nombre accesible completo; las redes sociales se etiquetan a partir de su URL sin cambiar la configuración administrativa; la ayuda PQRSD se muestra mediante un icono a la derecha del título del campo Tipo al pasar el mouse, enfocarlo o tocarlo.
