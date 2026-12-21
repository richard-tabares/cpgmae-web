# Spec: 029-Alineación de secciones y rutas del portal

## 1. Contexto y Objetivo

El formulario de páginas usa claves de sección (`atencion`, `planes`) distintas a los prefijos reales del portal (`atencion-y-servicios`, `planes-y-proyectos`). Esto genera URLs huérfanas, rechaza enlaces internos válidos en menús y deja etiquetas inconsistentes en el buscador. El objetivo es unificar el catálogo de secciones, etiquetas, prefijos públicos y rutas estáticas en una sola fuente de verdad, con base de datos limpia y sin migración de páginas antiguas.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero crear páginas dentro de las secciones reales del portal para que sus URLs, el menú y la búsqueda sean coherentes.
- **Fuera de Alcance:**
  - Migrar o conservar páginas creadas con claves antiguas (`atencion`, `planes`).
  - Permitir que una página reemplace una landing estática.
  - Rutas personalizadas independientes de la sección.
  - Agregar selector visual de páginas en el formulario de menú.
  - Cambiar el diseño visual del panel o del portal.
  - Modificar rutas estáticas existentes del portal.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Inicial / Por defecto:** El selector de sección muestra las etiquetas oficiales y usa los valores corregidos. La sección inicial sigue siendo `institucional`. Los filtros y tablas administrativas muestran las mismas etiquetas.
- **Cargando:** Los botones de guardado se deshabilitan durante la petición.
- **Éxito:** Al crear una página se muestra la URL generada con el prefijo real. Al guardar un menú se aceptan rutas públicas existentes.
- **Sin Datos (Empty):** Sin páginas se mantiene el estado vacío actual.
- **Error:** Si la URL de la página choca con una ruta estática o un código reservado, se informa un mensaje claro y no se guarda. Si un enlace interno de menú no existe en el catálogo ni en el registro de URLs, se rechaza con mensaje de validación.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Sección:** Obligatoria. Valores permitidos: `institucional`, `transparencia`, `atencion-y-servicios`, `participa`, `planes-y-proyectos`, `datos-abiertos`, `politicas`, `otra`.
  - **Slug:** Obligatorio, reglas actuales de slug. No puede coincidir con rutas reservadas dentro de la sección.
  - **Enlace interno de menú:** Ruta estática conocida del catálogo o URL registrada de contenido publicado.
- **Slugs reservados por sección:**
  - `institucional`: `directorio`, `estructura-organica`, `mipg`, `mision-vision`, `objetivos`, `quienes-somos`.
  - `atencion-y-servicios`: `canales`, `citas`, `portafolio`, `preguntas-frecuentes`, `tramites`.
  - `participa`: `consultas-foros`, `informes`, `mecanismos`, `rendicion-de-cuentas`.
  - `planes-y-proyectos`: `informes`, `planes`, `proyectos`.
  - `politicas`: `accesibilidad`, `derechos-de-autor`, `privacidad`, `terminos`.
  - `transparencia`: `info-entidad`, `normatividad`, `contratacion`, `planeacion`, `tramites`, `participa`, `datos-abiertos`, `grupos-interes`, `obligacion-reporte`, `tributaria`.
- **Respuestas Esperadas:** Página con `url = /{section}/{slug}`; enlaces de menú validados contra catálogo estático y registro de URLs.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas
- **RF-01:** EL SISTEMA DEBE usar un catálogo único para secciones de páginas, etiquetas, prefijos públicos, rutas estáticas y rutas reservadas.
- **RF-02:** EL SISTEMA DEBE clasificar las páginas con los códigos `atencion-y-servicios` y `planes-y-proyectos` en lugar de `atencion` y `planes`.

### Disparados por Eventos
- **RF-03:** CUANDO el administrador crea o edita una página, EL SISTEMA DEBE generar su URL como `/{section}/{slug}` usando el prefijo real de la sección.
- **RF-04:** CUANDO el administrador guarda una página, EL SISTEMA DEBE rechazarla si su URL coincide con una ruta estática o un código reservado.
- **RF-05:** CUANDO el administrador guarda un enlace interno de menú, EL SISTEMA DEBE aceptarlo si existe en el catálogo de rutas públicas o en el registro de URLs de contenido.
- **RF-06:** CUANDO el administrador intenta usar una ruta inexistente como `/atencion` o `/busqueda`, EL SISTEMA DEBE rechazarla.

### Basados en Estado
- **RF-07:** MIENTRAS el panel administrativo muestra secciones, EL SISTEMA DEBE usar las mismas etiquetas oficiales del catálogo.
- **RF-08:** MIENTRAS el buscador indexa o filtra contenido, EL SISTEMA DEBE usar los códigos y etiquetas unificados; eventos y preguntas frecuentes se clasifican bajo `atencion-y-servicios`.

### Respuestas a Errores y Excepciones
- **RF-09:** SI una página choca con una ruta reservada, EL SISTEMA DEBE impedir el guardado y mostrar un mensaje que indique la URL reservada.
- **RF-10:** SI el enlace interno de un menú no existe en el catálogo ni en el registro de URLs, EL SISTEMA DEBE rechazarlo con un mensaje de validación.

### Funciones Opcionales / Condicionales
- **RF-11:** DONDE la sección sea `otra`, EL SISTEMA DEBE mantener la URL `/otra/{slug}`.
- **RF-12:** DONDE la base de datos esté limpia, EL SISTEMA DEBE inicializarse con los nuevos valores sin requerir migración de páginas antiguas.
- **RF-13:** DONDE una página se publique, EL SISTEMA DEBE mantener la validación actual de URL canónica en la ruta catch-all.

## 6. Criterios de Aceptación

- [ ] Crear una página en “Atención y Servicios” con slug `horarios-de-atencion` genera `/atencion-y-servicios/horarios-de-atencion`.
- [ ] Crear una página en “Planes y Proyectos” genera `/planes-y-proyectos/{slug}`.
- [ ] Crear una página con sección `institucional` y slug `directorio` falla con mensaje de ruta reservada.
- [ ] Crear una página con sección `transparencia` y slug `normatividad` falla con mensaje de ruta reservada.
- [ ] Desde el panel se puede crear un ítem de menú hacia `/atencion-y-servicios` y `/buscar`.
- [ ] El panel rechaza enlaces de menú `/atencion` y `/busqueda`.
- [ ] El buscador muestra la faceta “Atención y Servicios” y clasifica eventos y preguntas frecuentes con `atencion-y-servicios`.
- [ ] Los filtros y tablas del panel muestran las etiquetas unificadas.
- [ ] Las pruebas unitarias, de integración, lint, typecheck y OpenAPI pasan.

## 7. Dudas Abiertas / Pendientes

- [x] Base de datos limpia: no migrar páginas antiguas.
- [x] Mantener `otra` como `/otra/{slug}`.
- [x] Bloquear colisiones con error.
- [x] Corregir validación de menús sin agregar selector de páginas.
