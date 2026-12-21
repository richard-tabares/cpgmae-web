# Spec: 028 — Etiquetas en español en listados y resultados del portal público

## 1. Contexto y Objetivo

En el portal público, varias vistas que listan o muestran el detalle de un elemento presentan códigos internos provenientes de la API en lugar de etiquetas legibles en español. El caso visible en el modal de búsqueda muestra `page · info-entidad`, pero el mismo problema aparece en listados y detalles de normas, contratos, planes, proyectos, informes, eventos y en la página de inicio con códigos como `en_ejecucion`, `plan_accion`, `informe_gestion`, `upcoming` o `info-entidad`.

El objetivo es que todas las vistas públicas muestren etiquetas en español legibles para tipos de contenido, secciones, tipos de norma/contrato/plan/informe y estados, sin modificar los datos, filtros ni contratos de la API, y sin afectar el panel administrativo.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero leer los tipos, secciones y estados en español para entender qué es cada elemento listado sin interpretar códigos técnicos.
- **Historia Secundaria:** Como visitante quiero que un mismo tipo o estado se muestre con la misma etiqueta en todas las vistas del portal público.
- **Fuera de Alcance (Out of Scope):**
  - Cambios a la API, contratos compartidos, base de datos o reglas de filtrado y búsqueda.
  - Cambios al panel administrativo.
  - Traducción de textos libres escritos por administradores (resúmenes, objetos contractuales, títulos, descripciones, tipos de documento contractual, nombres de categorías, etc.).
  - Cambios visuales, de maquetación o de accesibilidad distintos a reemplazar el texto del código por la etiqueta en español.
  - Agregar nuevos tipos, estados o secciones que no existan en los contratos actuales.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Las vistas públicas muestran las etiquetas en español de los tipos, secciones y estados conocidos.
  - **Cargando:** Sin cambios; se conservan los estados de carga existentes.
  - **Éxito:** Los listados, resultados de búsqueda y detalles muestran etiquetas en español en lugar de códigos internos.
  - **Sin Datos (Empty):** Sin cambios; se conservan los estados vacíos existentes.
  - **Error:** Sin cambios; se conservan las alertas y estados de error existentes.
- **Vistas afectadas:**
  - Modal de búsqueda del portal (header y Transparencia): metadatos de cada resultado (tipo, sección, fecha) y opciones del filtro Tipo.
  - Página `/buscar`: opciones del filtro Tipo, metadatos de cada resultado (tipo, sección, fecha) y metadatos de sección cuando aplica.
  - Página de inicio: estado mostrado en las tarjetas de proyectos y convenios.
  - `/normatividad` y `/normatividad/[slug]`: tipo de norma, estado de vigencia y texto descriptivo del detalle.
  - `/contratacion` y `/contratacion/[slug]`: tipo de contratación y estado.
  - `/planes-y-proyectos/planes` y su detalle: tipo de plan.
  - `/planes-y-proyectos/proyectos` y su detalle: estado del proyecto.
  - `/planes-y-proyectos/informes` y su detalle: tipo de informe.
  - `/eventos/[slug]`: estado del evento.
- **Accesibilidad:** Se conservan la semántica, los encabezados, los enlaces, los textos alternativos y los anuncios existentes; solo cambia el texto visible del código por la etiqueta en español.

## 4. Requerimientos de Datos y Validaciones

- **Etiquetas de tipo de contenido de búsqueda:**
  - `page` → Página
  - `news` → Noticia
  - `event` → Evento
  - `norm` → Norma
  - `norm_comment` → Comentario de norma
  - `contract` → Contrato
  - `project` → Proyecto
  - `plan` → Plan
  - `report` → Informe
  - `dataset` → Conjunto de datos
  - `faq` → Pregunta frecuente
  - `gallery` → Galería
  - `budget` → Presupuesto
- **Etiquetas de sección de búsqueda:**
  - `info-entidad` → Información de la entidad
  - `normatividad` → Normatividad
  - `contratacion` → Contratación
  - `planeacion` → Planeación, Presupuesto e Informes
  - `tramites` → Trámites
  - `participa` → Participa
  - `datos-abiertos` → Datos abiertos
  - `grupos-interes` → Información específica para grupos de interés
  - `obligacion-reporte` → Obligación de reporte de información específica por parte de la entidad
  - `tributaria` → Información tributaria en entidades territoriales locales
- **Etiquetas de norma:**
  - Tipos: `ley` → Ley, `decreto` → Decreto, `resolucion` → Resolución, `acuerdo` → Acuerdo, `circular` → Circular, `ordenanza` → Ordenanza, `otro` → Otro.
  - Vigencia: `vigente` → Vigente, `derogada` → Derogada, `modificada` → Modificada, `compilada` → Compilada.
- **Etiquetas de contratación:**
  - Tipos: `contrato` → Contrato, `convenio` → Convenio.
  - Estados: `celebrado` → Celebrado, `en_ejecucion` → En ejecución, `terminado` → Terminado, `liquidado` → Liquidado, `otro` → Otro.
- **Etiquetas de planeación:**
  - Tipos de plan: `plan_accion` → Plan de acción, `plan_desarrollo` → Plan de desarrollo, `plan_anticorrupcion` → Plan anticorrupción, `otro` → Otro.
  - Estados de proyecto: `formulacion` → Formulación, `en_ejecucion` → En ejecución, `terminado` → Terminado, `suspendido` → Suspendido, `otro` → Otro.
  - Tipos de informe: `informe_gestion` → Informe de gestión, `rendicion_cuentas` → Rendición de cuentas, `informe_anual` → Informe anual, `otro` → Otro.
- **Etiquetas de evento:**
  - `upcoming` → Próximo
  - `ongoing` → En curso
  - `past` → Finalizada
- **Valores desconocidos:** Si un código no tiene etiqueta definida, se muestra el valor original recibido de la API.
- **Respuestas Esperadas:** Se conservan sin cambios los contratos y respuestas actuales de la API; las etiquetas se derivan de los códigos recibidos.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar en español los tipos de contenido, tipos de norma, contratación, plan e informe y estados de vigencia, contrato, proyecto y evento en todas las vistas públicas que los presenten.
- **RF-02:** EL SISTEMA DEBE mostrar en español los nombres de sección en el modal de búsqueda y en `/buscar`.
- **RF-03:** EL SISTEMA DEBE mostrar las opciones del filtro Tipo con etiquetas en español en el modal de búsqueda y en `/buscar`.
- **RF-04:** EL SISTEMA DEBE usar la misma etiqueta para un mismo código en todas las vistas públicas.
- **RF-05:** EL SISTEMA DEBE conservar los valores originales enviados a la API y la lógica de filtros, búsqueda y navegación.
- **RF-06:** EL SISTEMA DEBE mantener sin cambios el panel administrativo.

### Disparados por Eventos (Event-driven)

- **RF-07:** CUANDO una búsqueda devuelve resultados, EL SISTEMA DEBE mostrar el tipo y la sección de cada resultado con sus etiquetas en español.
- **RF-08:** CUANDO el usuario abre el filtro Tipo en el buscador, EL SISTEMA DEBE listar las opciones disponibles con etiquetas en español.
- **RF-09:** CUANDO el visitante carga un listado o detalle público con tipo o estado, EL SISTEMA DEBE mostrar la etiqueta en español correspondiente.

### Basados en Estado (State-driven)

- **MIENTRAS** una vista pública muestre un tipo o estado conocido, EL SISTEMA DEBE renderizar la etiqueta en español y no el código interno.
- **MIENTRAS** una vista pública reciba un tipo o estado desconocido, EL SISTEMA DEBE renderizar el valor original recibido.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-10:** SI el código de tipo, sección o estado no existe en el catálogo de etiquetas, ENTONCES EL SISTEMA DEBE mostrar el valor original sin fallar ni dejar el campo vacío.
- **RF-11:** SI la carga de datos falla, ENTONCES EL SISTEMA DEBE conservar el manejo de error existente en cada vista.

### Funciones Opcionales / Condicionales

- **RF-12:** DONDE una vista pública no muestre tipos, secciones ni estados, EL SISTEMA DEBE permanecer sin cambios.

## 6. Criterios de Aceptación

- [ ] El modal de búsqueda muestra `Página · Información de la entidad · 15 de diciembre de 2026` para el resultado del ejemplo.
- [ ] El modal de búsqueda y `/buscar` muestran `Noticia`, `Norma`, `Contrato`, `Proyecto`, `Plan`, `Informe`, `Conjunto de datos`, `Pregunta frecuente`, `Galería` y `Presupuesto` en lugar de sus códigos.
- [ ] Las opciones del filtro Tipo en el modal y en `/buscar` muestran etiquetas en español con su conteo.
- [ ] Las secciones de búsqueda se muestran con nombre legible; `info-entidad` se muestra como `Información de la entidad`.
- [ ] Inicio muestra los estados de proyectos y convenios en español.
- [ ] `/normatividad` y su detalle muestran tipo de norma y estado de vigencia en español.
- [ ] `/contratacion` y su detalle muestran tipo y estado de contratación en español.
- [ ] Los listados y detalles de planes, proyectos e informes muestran el tipo o estado en español.
- [ ] El detalle de evento muestra su estado en español.
- [ ] Un código desconocido se muestra tal como llega desde la API.
- [ ] El panel administrativo, la API y los contratos compartidos permanecen sin cambios funcionales.
- [ ] Pasan las pruebas unitarias, lint, typecheck y build de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario:
  - El alcance es todo el portal público.
  - Los códigos de sección también se traducen a nombres legibles.
  - El panel administrativo no se incluye.
  - Los valores desconocidos se muestran con su valor original.
