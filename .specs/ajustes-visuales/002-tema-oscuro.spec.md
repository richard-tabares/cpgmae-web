# Spec: 002-Tema oscuro del portal público y del panel administrativo

## 1. Contexto y Objetivo
La identidad visual de CPGMAE solo define tema claro, mientras que el portal público y el panel administrativo se usan en entornos con poca luz y durante jornadas prolongadas. Esta funcionalidad agrega un tema oscuro accesible, activable y desactivable manualmente en cada portal, con preferencia independiente por portal y con origen único en la identidad institucional. El objetivo es reducir la fatiga visual sin comprometer el contraste WCAG 2.1 AA, la Resolución 1519 de 2020, los activos oficiales GOV.CO ni la impresión en claro.

## 2. Historias de Usuario & Fuera de Alcance
- **Historia Principal:** Como persona que navega el portal público o administra contenidos quiero activar y desactivar un tema oscuro en el portal que estoy usando para mejorar la lectura en condiciones de poca luz, recordando mi elección en ese portal sin afectar al otro.
- **Historia Secundaria:** Como equipo de desarrollo quiero que los colores oscuros se deriven de la fuente única de identidad para mantener consistencia, trazabilidad y contraste verificable.
- **Fuera de Alcance (Out of Scope):**
  - Seguir automáticamente la preferencia del sistema operativo o un horario.
  - Selector de tres estados claro/oscuro/sistema.
  - Sincronizar la preferencia entre portal público y panel administrativo.
  - Guardar la preferencia en la cuenta del usuario, en la API o en la base de datos.
  - Tema independiente por página o por sección dentro de un portal.
  - Temas de alto contraste, daltonismo, colores personalizables o acentos configurables.
  - Modificar los colores oficiales, logotipos o activos de GOV.CO y Marca Colombia.
  - Invertir, filtrar o alterar imágenes editoriales, PDF, mapas o contenido embebido de terceros.
  - Generar documentos o PDF en tema oscuro.
  - Rediseñar disposición, tipografía, espaciado, componentes o flujos existentes.
  - Cambiar reglas de acceso, indexación o visibilidad del catálogo interno de componentes.
  - Cambios en API, base de datos, contratos compartidos, autenticación o reglas de negocio.
  - Animaciones, transiciones llamativas o movimiento automático del tema.
  - Cambiar la regla institucional del amarillo como color exclusivamente decorativo.

## 3. Especificación de UI / UX (Estados de la Interfaz)
- **Matriz de Estados:**
  - **Inicial / Por defecto:** Toda primera visita inicia en tema claro en ambos portales. El portal público agrupa las rutas públicas y el catálogo interno; el panel administrativo agrupa el acceso, la recuperación de contraseña y las rutas de gestión. Cada portal muestra un botón de alternancia de tema en su encabezado.
  - **Conmutación:** El botón indica su estado sin depender solo del color y tiene nombre accesible "Tema oscuro". Al activarlo se aplica el tema oscuro de inmediato al portal activo, sin recargar la página y conservando el foco en el botón.
  - **Persistencia:** La preferencia se guarda en el navegador de forma independiente para cada portal y se mantiene entre páginas, recargas y sesiones del navegador. Cambiar el tema en un portal no modifica el tema del otro.
  - **Cargando:** No existe indicador de carga para el cambio de tema. La preferencia guardada del portal se aplica en el primer render visible para evitar destellos de tema incorrecto.
  - **Éxito:** El cambio de tema se anuncia a tecnologías de asistencia sin mover el foco y el estado activado del botón se expone semánticamente.
  - **Sin Datos (Empty):** No aplica; la funcionalidad no presenta listados ni colecciones de datos.
  - **Error:** Si la preferencia guardada es inválida o no puede leerse, se usa tema claro. Si el almacenamiento del navegador no está disponible, el tema funciona durante la sesión actual sin bloquear la interfaz.
  - **Foco:** Todo elemento interactivo conserva un anillo de foco visible con contraste mínimo de 3:1 respecto al fondo adyacente en ambos temas.
  - **Impresión:** Cualquier página se imprime en tema claro aunque el tema oscuro esté activo en pantalla.
  - **Activos oficiales:** Cuando la barra o el pie GOV.CO estén visibles, conservan el azul oficial y el blanco institucionales. El logotipo oficial y Marca Colombia no se modifican; si el fondo oscuro reduce su legibilidad se ubican sobre un contenedor de fondo claro institucional.
  - **Contenido embebido:** PDF, mapas, videos y contenido de terceros conservan su apariencia original.
  - **Movimiento reducido:** Si el usuario prefiere movimiento reducido, el cambio de tema no ejecuta transiciones no esenciales.
  - **Superposiciones:** Diálogos, menús desplegables y notificaciones heredan el tema activo del portal.

## 4. Requerimientos de Datos y Validaciones
- **Campos y Reglas:**
  - **Preferencia de tema:** Opcional. Valor conceptual `claro` u `oscuro`, asociado a un portal específico. La ausencia equivale a `claro`.
  - **Portal:** Obligatorio. Identifica si la preferencia pertenece al portal público o al panel administrativo.
  - **Validez de la preferencia:** Un valor distinto de `claro` u `oscuro` se considera ausente y produce `claro`.
  - **Token de tema oscuro:** Obligatorio. Nombre semántico, valor de color, uso permitido, restricción y relación con el token claro correspondiente.
  - **Par de contraste oscuro:** Obligatorio. Color de primer plano, color de fondo, relación de contraste, tamaño de texto o control, uso previsto y resultado.
  - **Umbral de contraste:** Obligatorio. Mínimo 4.5:1 para texto normal y 3:1 para texto grande y controles.
  - **Versión de identidad:** La fuente única de identidad debe estar en versión 2.0.0 con el tema oscuro declarado y su matriz de contraste actualizada.
- **Respuestas Esperadas:**
  - No se requieren nuevas respuestas de API ni cambios en contratos de backend.
  - La preferencia se resuelve localmente en el navegador y en el renderizado inicial del portal correspondiente.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL PORTAL PÚBLICO Y EL PANEL ADMINISTRATIVO DEBEN ofrecer un botón para activar y desactivar el tema oscuro.
- **RF-02:** EL SISTEMA DEBE iniciar en tema claro cuando no exista una preferencia guardada para el portal activo.
- **RF-03:** CADA PORTAL DEBE almacenar su preferencia de tema de forma independiente de la del otro portal.
- **RF-04:** CADA PORTAL DEBE conservar su preferencia de tema entre páginas, recargas y sesiones del navegador.
- **RF-05:** LA PREFERENCIA DEL PORTAL PÚBLICO NO DEBE afectar el tema del panel administrativo ni la del panel administrativo afectar al portal público.
- **RF-06:** EL TEMA OSCURO DEBE cubrir todas las rutas del portal público, las pantallas de acceso y el panel administrativo.
- **RF-07:** TODO VALOR VISUAL DEL TEMA OSCURO DEBE provenir de la fuente única de identidad en su versión 2.0.0.
- **RF-08:** TODO PAR TEXTO/FONDO DEL TEMA OSCURO DEBE cumplir contraste mínimo de 4.5:1 para texto normal y de 3:1 para texto grande y controles.
- **RF-09:** TODO INDICADOR DE FOCO DEL TEMA OSCURO DEBE alcanzar contraste mínimo de 3:1 respecto al fondo adyacente.
- **RF-10:** NINGÚN ESTADO O ACCIÓN DEBE comunicarse únicamente mediante color en el tema oscuro.
- **RF-11:** EL AMARILLO INSTITUCIONAL DEBE permanecer limitado a formas decorativas en el tema oscuro.
- **RF-12:** LA BARRA Y EL PIE OFICIALES GOV.CO DEBEN conservar sus colores institucionales cuando estén visibles en el tema oscuro.
- **RF-13:** LOS ACTIVOS OFICIALES DE LOGOTIPO Y MARCA COLOMBIA NO DEBEN modificarse para el tema oscuro.
- **RF-14:** LA IMPRESIÓN DE CUALQUIER PÁGINA DEBE realizarse en tema claro independientemente del tema activo en pantalla.
- **RF-15:** EL CONTENIDO EMBEBIDO DE TERCEROS, PDF Y MAPAS NO DEBE alterarse por el tema oscuro.
- **RF-16:** LA PREFERENCIA DE TEMA DEBE aplicarse antes de la primera pintura visible para evitar destellos de tema incorrecto.
- **RF-17:** EL CAMBIO DE TEMA NO DEBE recargar la página ni perder el estado de la interfaz.
- **RF-18:** LOS CONTROLES NATIVOS DE FORMULARIO DEBEN reflejar el esquema de color del tema activo.
- **RF-19:** TODO COMPONENTE Y ESTADO DEL CATÁLOGO INTERNO DEBE visualizarse correctamente en ambos temas.
- **RF-20:** EL BOTÓN DE TEMA DEBE permanecer disponible en todo momento en el encabezado de cada portal.

### Disparados por Eventos (Event-driven)
- **RF-21:** CUANDO el usuario activa el botón de tema en un portal, EL SISTEMA DEBE cambiar inmediatamente el tema de ese portal.
- **RF-22:** CUANDO el usuario activa el botón de tema, EL SISTEMA DEBE guardar la preferencia solo para el portal activo.
- **RF-23:** CUANDO el usuario recarga o navega dentro del mismo portal, EL SISTEMA DEBE aplicar la preferencia guardada de ese portal.
- **RF-24:** CUANDO el usuario navega entre páginas del mismo portal, EL SISTEMA DEBE mantener el tema sin parpadeo.
- **RF-25:** CUANDO el usuario cambia de tema, EL SISTEMA DEBE anunciar el nuevo estado a tecnologías de asistencia sin mover el foco.
- **RF-26:** CUANDO el usuario cambia de tema, EL SISTEMA DEBE conservar el foco en el botón de tema.
- **RF-27:** CUANDO el usuario opera el botón de tema con teclado, EL SISTEMA DEBE obtener el mismo comportamiento que con puntero.
- **RF-28:** CUANDO se actualice la fuente única de identidad, LOS ARTEFACTOS DERIVADOS DEBEN regenerarse y validarse.

### Basados en Estado (State-driven)
- **RF-29:** MIENTRAS el tema oscuro esté activo, EL SISTEMA DEBE exponer el estado activado del botón a tecnologías de asistencia.
- **RF-30:** MIENTRAS el tema oscuro esté activo, EL SISTEMA DEBE declarar el esquema de color oscuro para los controles nativos.
- **RF-31:** MIENTRAS el usuario prefiera movimiento reducido, EL SISTEMA DEBE eliminar las transiciones no esenciales del cambio de tema.
- **RF-32:** MIENTRAS la preferencia guardada sea inválida o no legible, EL SISTEMA DEBE usar el tema claro para ese portal.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-33:** SI el almacenamiento del navegador no está disponible, ENTONCES EL SISTEMA DEBE aplicar el tema en la sesión actual y continuar sin bloquear la interfaz.
- **RF-34:** SI un par de contraste del tema oscuro no alcanza el umbral declarado, ENTONCES LA VALIDACIÓN DEBE fallar.
- **RF-35:** SI un valor visual no existe en la fuente única de identidad, ENTONCES LA VALIDACIÓN DEBE fallar.
- **RF-36:** SI el usuario imprime con el tema oscuro activo, ENTONCES EL DOCUMENTO IMPRESO DEBE usar el tema claro.
- **RF-37:** SI el usuario cambia de portal, ENTONCES EL SISTEMA DEBE aplicar la preferencia almacenada del portal destino sin modificar la del portal anterior.

### Funciones Opcionales / Condicionales
- **RF-38:** DONDE existan diálogos, menús desplegables o notificaciones, EL SISTEMA DEBE aplicarles el tema activo del portal.
- **RF-39:** DONDE el logotipo oficial se muestre sobre fondo oscuro, EL SISTEMA DEBE conservar su contraste visible sin modificar el activo oficial.
- **RF-40:** DONDE existan barra o pie GOV.CO visibles, EL SISTEMA DEBE mantener sus colores oficiales sin heredar los tokens oscuros.

## 6. Criterios de Aceptación
- [ ] El portal público y el panel administrativo muestran un botón de tema operable con teclado, con foco visible y estado comunicado semánticamente.
- [ ] Toda primera visita y todo valor inválido inician en tema claro.
- [ ] La preferencia del portal público y la del panel administrativo se conservan de forma independiente tras recargar y navegar.
- [ ] Cambiar el tema en un portal no altera el tema del otro portal.
- [ ] El tema guardado se aplica sin destello de tema incorrecto al cargar o navegar.
- [ ] El 100 % de los pares de contraste del tema oscuro cumple 4.5:1 para texto normal y 3:1 para texto grande y controles.
- [ ] El foco visible del tema oscuro cumple al menos 3:1.
- [ ] Todas las rutas públicas, las pantallas de acceso, el panel administrativo y el catálogo interno se ven correctamente en ambos temas.
- [ ] Todos los componentes y estados del catálogo, incluidos diálogos, menús y notificaciones, heredan el tema activo.
- [ ] La barra y el pie GOV.CO conservan sus colores oficiales cuando se muestran.
- [ ] Los logotipos oficiales no se modificaron y son legibles en ambos temas.
- [ ] La impresión sale en claro aunque el tema oscuro esté activo.
- [ ] PDF, mapas y contenido embebido no se alteran.
- [ ] Con movimiento reducido no hay transiciones no esenciales.
- [ ] La fuente única de identidad está en versión 2.0.0, los artefactos derivados están sincronizados y la validación de tokens pasa.
- [ ] Existen pruebas automatizadas de tokens, tema, botón, persistencia, independencia entre portales, accesibilidad y no destello.
- [ ] Lint, typecheck, pruebas, accesibilidad, build y E2E afectados pasan.
- [ ] No se modificaron API, base de datos, contratos compartidos ni reglas de negocio.
- [ ] No se creó ningún commit ni push durante la tarea.

## 7. Dudas Abiertas / Pendientes
- [ ] [NECESITA ACLARACIÓN] Confirmar que las pantallas de acceso y recuperación de contraseña usan la preferencia del panel administrativo; se asumió así porque conducen a gestión.
- [ ] [DECISIÓN FUTURA] Evaluar en una versión posterior si la preferencia se sincroniza con la cuenta del usuario o si se agrega seguimiento opcional de la preferencia del sistema.
