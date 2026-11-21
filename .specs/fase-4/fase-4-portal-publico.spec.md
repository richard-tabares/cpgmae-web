# Spec: Fase 4 — Portal público

> Fase: 4 — Portal público.
> Depende de: T1.2 — Contratos y cliente API; T1.3 — Sistema de diseño accesible; T3.1 — Better Auth, RBAC y MFA; T3.3 a T3.8 — Contenido, misional y búsqueda; T3.10 — PQRSD público.
> Entregable asociado: portal público navegable, accesible, indexable y conectado a la API completa.
> Cubre: T4.1 a T4.15.
> Fuente funcional: `Sitio Web.md` secciones 8.1 a 8.8, 9, 10, 11.1, 12.2, 14.2, 14.4, 14.6, 15 y 19.
> Marco técnico: `.specs/constitution.md` secciones 3, 5, 6, 7, 8, 9 y 11.
> Plan técnico: [fase-4-portal-publico](./fase-4-portal-publico.plan.md).
> Estado: implementada y validada.

## 1. Contexto y Objetivo

La Fase 3 dejó una API completa para contenido, información misional, búsqueda, archivos, PQRSD y autenticación. Sin embargo, `apps/web` solo tiene un layout raíz, una portada provisional y el catálogo interno de componentes. No existen rutas públicas, navegación GOV.CO, páginas de Transparencia, buscador, noticias, formulario PQRSD, metadatos SEO ni consumo de redirecciones. Esta fase construye el portal público completo sobre la API existente, con una única fuente canónica por contenido, renderizado en servidor, revalidación por evento y cumplimiento WCAG 2.1 AA. No implementa el panel administrativo, la migración de contenido ni la operación de infraestructura.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia principal:** Como ciudadano quiero consultar la información pública, buscar contenido, leer noticias, descargar documentos y radicar o seguir una PQRSD desde un portal accesible para ejercer mis derechos sin acudir presencialmente.
- **Historias secundarias:**
  - Como responsable de comunicaciones quiero publicar noticias y contenido para informar a la ciudadanía sin duplicar información entre menús.
  - Como responsable de Transparencia quiero que las 10 secciones obligatorias estén publicadas y fechadas para cumplir la Resolución 1519 de 2020.
  - Como ciudadano con discapacidad quiero navegar con teclado, lector de pantalla y zoom para acceder a todo el contenido.
  - Como solicitante quiero radicar una PQRSD con adjuntos y consultar su estado con el radicado y el código de consulta para hacer seguimiento.
  - Como visitante que llega desde un motor de búsqueda quiero metadatos, sitemap, RSS y datos estructurados para encontrar el contenido público.
  - Como equipo de desarrollo quiero rutas, componentes y estados reutilizables para construir el panel administrativo sin duplicar lógica.
- **Aporta a:** T5.1, T6.4, T7.1, T7.3, T7.4 y T7.5.
- **Fuera de Alcance (Out of Scope):**
  - Interfaz del panel administrativo; corresponde a la Fase 5.
  - Migración del contenido legacy y redirecciones históricas; corresponden a la Fase 6.
  - Tablas, contratos y endpoints nuevos para participación, citas, trámites o portafolio; se resuelven con páginas, FAQ, eventos, documentos y enlaces externos.
  - Motor de reserva de citas, pasarela de pagos, autenticación ciudadana, foros con hilos y comentarios en noticias.
  - Captcha de terceros; el antispam se resuelve con honeypot, control de tiempo y límites de la API.
  - Carga o reproducción de video y audio.
  - Analítica, cookies no esenciales y consentimiento de marketing.
  - CSP con nonce, TLS, HSTS, WAF, backups y monitoreo de infraestructura; corresponden a T7.2 y a la entidad.
  - Contenido editorial real, textos legales definitivos y logo vectorial; dependen de la entidad.
  - Cambio de idioma, modo oscuro, PWA y notificaciones push.
  - Workflows de CI, commits y despliegue; los administra el usuario.

## 3. Especificación de UI / UX (Estados de la Interfaz)

### 3.1 Matriz global

- **Inicial / Por defecto:** la página muestra el layout público con barra GOV.CO, encabezado, navegación, contenido principal, migas cuando aplique y footer completo.
- **Cargando:** las regiones con datos muestran esqueletos o indicadores con `aria-busy`; el contenido estructural permanece visible.
- **Éxito:** el contenido publicado se presenta con título, fecha, tipo y metadatos; las acciones confirman el resultado con texto visible y región `aria-live` cuando corresponde.
- **Sin Datos (Empty):** la región muestra un mensaje claro, la causa y una acción siguiente; el resto de la página sigue disponible.
- **Error de datos:** la región muestra un mensaje genérico en español, un identificador de solicitud cuando exista y una acción de reintento.
- **Error de ruta:** una ruta inexistente responde 404 con buscador, navegación principal y enlaces de recuperación.
- **Error del servidor:** un fallo no controlado responde 500 con mensaje genérico y vías de contacto; no expone trazas.
- **API degradada:** si una fuente falla, las demás regiones se renderizan y la región afectada muestra error con reintento.
- **Contenido programado:** no aparece en el portal ni en el sitemap; una URL directa responde 404.
- **Contenido eliminado lógicamente:** no aparece en listados, búsqueda, sitemap ni descargas; una URL directa responde 404 salvo que exista una redirección activa.
- **Redirección:** una ruta con redirección activa responde con el código registrado y el destino canónico.
- **Mantenimiento:** fuera de alcance de esta fase.

### 3.2 Navegación y layout

- **Menú cerrado:** los elementos de primer nivel son enlaces o botones con `aria-expanded="false"`.
- **Menú abierto:** el submenú se anuncia, el foco permanece dentro de la navegación y Escape lo cierra devolviendo el foco al disparador.
- **Menú móvil cerrado:** el botón muestra la etiqueta “Abrir menú” y el panel no es accesible.
- **Menú móvil abierto:** el botón muestra “Cerrar menú”, el panel ocupa el ancho disponible y el foco se gestiona sin trampas.
- **Ruta activa:** el enlace correspondiente tiene `aria-current="page"`.
- **Migas de pan:** se muestran en páginas internas, incluyen Inicio y el ancestro canónico, y no aparecen en la portada.

### 3.3 Búsqueda

- **Inicial:** el formulario está visible, no se consulta la API y se explican los filtros disponibles.
- **Cargando:** se muestra el número de resultados previo o esqueletos y el formulario permanece usable.
- **Con resultados:** se muestra el total, los filtros aplicados, las facetas con conteos y la lista paginada.
- **Sin resultados:** se muestra el término, los filtros aplicados y acciones para limpiarlos.
- **Error:** se muestra un mensaje genérico con reintento y se conservan los filtros en la URL.
- **Límite de uso:** una respuesta 429 muestra el tiempo de espera sugerido y no borra la consulta.

### 3.4 PQRSD

- **Inicial:** el formulario muestra tipologías, campos, ayuda contextual, aviso de privacidad y consentimiento.
- **Anónima:** al marcar la radicación anónima se ocultan y deshabilitan los datos personales.
- **Validación:** los errores se muestran junto al campo, se anuncian y el foco va al primer error.
- **Enviando:** el botón queda deshabilitado con `aria-busy` y se evita el doble envío.
- **Éxito:** se muestra el radicado, el código de consulta, la fecha límite y la advertencia de conservarlos.
- **Error de red:** se conserva lo diligenciado y se ofrece reintento.
- **Consulta exitosa:** se muestra el estado, la línea de tiempo, la respuesta y los adjuntos disponibles.
- **Consulta no encontrada:** se muestra un mensaje genérico que no revela si el radicado existe.

### 3.5 Descargas y enlaces externos

- **Descarga disponible:** el enlace informa tipo, tamaño y fecha del archivo.
- **Descarga no disponible:** se muestra un mensaje y una vía de contacto.
- **Enlace externo:** se abre en una pestaña nueva solo cuando el contenido lo indica, con texto que lo advierte y `rel="noopener noreferrer"`.

## 4. Requerimientos de Datos y Validaciones

Estructuras conceptuales. Tipos, tablas, contratos, archivos y algoritmos exactos se definen en el plan técnico.

### 4.1 Convenciones globales

- **Idioma:** todo el texto visible está en español de Colombia con lenguaje claro.
- **Fechas:** se presentan en zona horaria `America/Bogota` con día, mes y año; las fechas de publicación son visibles en listados y detalles.
- **Orden:** los listados públicos se ordenan del más reciente al más antiguo; el calendario de eventos próximos se ordena del más cercano al más lejano.
- **URLs canónicas:** cada contenido tiene una sola URL pública; los listados, filtros y búsquedas no duplican el contenido.
- **Fuente única:** la información obligatoria se aloja en Transparencia y los demás menús enlazan a la URL canónica.
- **Paginación:** los listados usan página y tamaño; la interfaz conserva los filtros al cambiar de página.
- **Metadatos:** cada página define título, descripción, URL canónica y datos sociales; los detalles usan los metadatos del contenido cuando existen.
- **Imágenes:** toda imagen informativa tiene texto alternativo; las decorativas tienen alternativa vacía; se muestran dimensiones para evitar saltos de diseño.
- **Contenido enriquecido:** el HTML publicado por la API se considera saneado; el portal no ejecuta scripts embebidos ni estilos del contenido.
- **Enlaces externos:** usan `rel="noopener noreferrer"` y se identifican cuando abren una pestaña nueva.
- **Documentos:** muestran título, descripción, tipo, fecha, versión, checksum y estado de accesibilidad cuando estén disponibles.
- **Errores:** los mensajes son genéricos, accionables y en español; no revelan detalles internos.
- **Reglas de negocio:** el portal no calcula plazos, no modera contenido, no autoriza permisos ni altera datos; solo presenta y envía datos válidos a la API.

### 4.2 Layout, contacto y footer

- **Barra GOV.CO:** presente en todas las páginas públicas; el logotipo enlaza a `https://www.gov.co`.
- **Identidad:** nombre de la entidad, logotipo institucional y enlace de regreso al inicio.
- **Buscador:** campo con etiqueta visible o accesible que envía a la página de búsqueda.
- **Menú principal:** Institucional, Planes y Proyectos, Transparencia, Atención y Servicios, Participa.
- **Nombres oficiales:** “Transparencia y acceso a la información pública” y “Atención y Servicios a la Ciudadanía” se usan en títulos y etiquetas accesibles.
- **Footer:** logotipo GOV.CO, marca Colombia, nombre de la entidad, dirección con departamento y municipio, teléfonos con prefijo, correo de contacto, correo de notificaciones judiciales, horario, redes sociales, línea anticorrupción cuando exista, enlaces a mapa del sitio y políticas, PQRSD, Transparencia, Datos abiertos, GOV.CO y copyright.
- **Datos de contacto:** provienen de la configuración pública; si un dato falta, el campo se omite y se muestra el enlace a canales de atención.
- **Políticas del footer:** términos y condiciones, privacidad y tratamiento de datos personales, derechos de autor y accesibilidad.
- **Redes sociales:** solo se muestran enlaces configurados; cada enlace tiene nombre accesible.

### 4.3 Portada

- **Hero institucional:** mensaje principal, nombre de la entidad y acceso destacado a PQRSD.
- **Accesos rápidos:** Transparencia, PQRSD, Datos abiertos, Rendición de cuentas, Portafolio de servicios y Canales de atención.
- **Noticias:** últimas noticias publicadas con fecha, categoría y enlace.
- **Proyectos y convenios:** contenido destacado o reciente con estado, fecha y enlace.
- **Servicios y trámites:** accesos a trámites aplicables y enlace a SUIT cuando corresponda.
- **Datos abiertos:** datasets recientes con formato, licencia y enlace.
- **Calendario:** próximos eventos con fecha, hora, lugar y enlace.
- **Sin carrusel:** no hay rotación automática, ticker ni movimiento no controlado.

### 4.4 Institucional y galería

- **Páginas institucionales:** Quiénes Somos, Misión y Visión, Objetivos específicos y MIPG.
- **Estructura orgánica:** enlace canónico a la sección de Transparencia correspondiente.
- **Galería de publicaciones:** documentos agrupados por cartillas, presentaciones y plegables.
- **Galería de fotografías:** álbumes por convenio, feria, foro o taller.
- **Álbum:** título, descripción, imágenes con texto alternativo, pie de foto y crédito.
- **Vacíos:** si no hay publicaciones o álbumes, se muestra un estado vacío con enlace a Transparencia.

### 4.5 Transparencia

- **Landing:** las 10 secciones en orden, con nombre, descripción, número de ítems, hasta tres ítems recientes y enlace.
- **Detalle:** listado cronológico de ítems con título, tipo, fecha, resumen y enlace canónico.
- **Buscador:** acceso a la búsqueda con el filtro de sección aplicado.
- **No aplicable:** la sección 10 muestra la justificación jurídica y no un listado vacío.
- **Vacíos:** una sección sin ítems muestra un estado vacío con enlace a la búsqueda y al contacto.
- **Fuente única:** los ítems enlazan al contenido canónico; la sección no replica el cuerpo del contenido.

### 4.6 Normatividad y contratación

- **Normas:** tipo, número, año, entidad emisora, epígrafe, resumen, estado de vigencia, fecha de publicación, enlace oficial y archivo cuando exista.
- **Filtros de normas:** texto, tipo, año y estado de vigencia.
- **Proyectos normativos:** título, cuerpo, fecha de inicio y fin del periodo de comentarios, estado abierto o cerrado.
- **Comentarios:** nombre, correo y comentario; solo se aceptan dentro del periodo abierto; se muestran los aprobados.
- **Contratos y convenios:** tipo, número, objeto, contratista, valor, modalidad, fechas, estado, enlace SECOP y documentos.
- **Filtros de contratación:** texto, tipo, estado y rango de fechas.
- **Manuales y cuantías:** se presentan como documentos o páginas canónicas de Transparencia.
- **SECOP:** enlaces a SECOP I y II cuando el registro los tenga.

### 4.7 Planeación, presupuesto, informes, proyectos y datos abiertos

- **Planes:** tipo, nombre, periodo, vigencia, archivo y enlace.
- **Presupuesto:** año, total aprobado, total ejecutado, notas e ítems con código, nombre, categoría, monto asignado y ejecutado.
- **Informes:** título, tipo, periodo, fecha, resumen y archivo.
- **Proyectos:** nombre, estado, fechas, presupuesto, descripción y archivo o imagen.
- **Datasets:** nombre, descripción, formatos, licencia, fecha, enlace a datos.gov.co y recursos con nombre, formato, tamaño y enlace.
- **Formatos abiertos:** los recursos descargables se presentan como CSV, JSON, XML, RDF, RSS u ODF cuando la API los exponga.
- **Moneda:** los valores se presentan en pesos colombianos con separador de miles y dos decimales cuando existan.
- **Vacíos:** cada listado muestra un estado vacío independiente.

### 4.8 Documentos y búsqueda

- **Documento:** título, descripción, tipo, fecha de publicación, fuente, autor, versión actual, checksum, accesibilidad y secciones de Transparencia.
- **Descarga:** enlace al archivo actual y a versiones anteriores cuando existan.
- **Búsqueda:** texto mínimo de dos caracteres o al menos un filtro; filtros por tipo, sección, categoría, año, fecha inicial y fecha final.
- **Resultados:** título, tipo, resumen, URL, fecha, categoría, sección y fragmento destacado.
- **Facetas:** conteos por tipo, sección, categoría y año.
- **Sin consulta:** la página no llama a la API y explica cómo buscar.
- **Sin resultados:** mensaje con término y filtros aplicados.
- **Fechas inválidas:** la fecha inicial no puede ser posterior a la final.

### 4.9 Noticias

- **Listado:** noticias publicadas con título, resumen, fecha, categoría, etiquetas e imagen.
- **Detalle:** título, cuerpo, autor, fuente, fecha, categorías, etiquetas e imagen de portada.
- **Categorías y etiquetas:** páginas filtradas por slug con paginación.
- **RSS:** feed con las noticias publicadas y enlaces canónicos.
- **Datos estructurados:** `NewsArticle` en el detalle.
- **Vacíos:** listados y bloques de portada muestran estado vacío.

### 4.10 Atención, servicios y participación

- **Canales:** teléfonos, correo, dirección, horario y enlaces oficiales desde la configuración pública.
- **PQRSD:** enlaces al formulario y a la consulta de estado.
- **Citas:** próximos eventos y datos de contacto; no hay motor de reserva.
- **Preguntas frecuentes:** agrupadas por categoría, con respuestas desplegables accesibles.
- **Portafolio y trámites:** páginas y documentos canónicos; enlaces a SUIT y al Portal Único del Estado.
- **Participa:** mecanismos, rendición de cuentas, consultas, foros, audiencias e informes.
- **Sin datos:** cada mecanismo sin contenido muestra un estado vacío con enlace a PQRSD o contacto.

### 4.11 PQRSD pública

- **Tipologías:** petición, queja, reclamo, solicitud de información, denuncia y sugerencia.
- **Campos obligatorios:** tipo, asunto de 5 a 150 caracteres, cuerpo de 20 a 5000 caracteres y consentimiento.
- **Radicación identificada:** nombre de hasta 150 caracteres y correo válido obligatorios.
- **Radicación anónima:** no admite nombre, documento, correo, teléfono ni dirección.
- **Campos opcionales:** tipo y número de documento, teléfono de hasta 30 caracteres y dirección de hasta 200 caracteres.
- **Adjuntos:** máximo 3 archivos de 10 MB cada uno; tipos permitidos por la API; se valida tipo, extensión, tamaño y firma.
- **Antispam:** campo honeypot oculto y control de tiempo mínimo; no se usa captcha.
- **Acuse:** radicado, código de consulta, fecha y hora de recibo, fecha límite y estado inicial.
- **Consulta:** radicado y código de consulta; muestra estado, historial, respuesta y adjuntos.
- **Privacidad:** el código de consulta no se registra en la URL ni en analítica; el aviso de tratamiento de datos es visible.
- **Límites:** una respuesta 429 informa espera y permite reintentar.

### 4.12 SEO, redirecciones y enlaces

- **Metadatos:** título único, descripción, canónica absoluta, Open Graph y Twitter Card.
- **Sitemap:** solo URLs canónicas publicadas y no eliminadas; excluye panel, API, BFF, búsqueda, filtros y contenido programado.
- **Robots:** permite el contenido público y bloquea panel, API, BFF y búsqueda.
- **Datos estructurados:** `Organization` y `WebSite` en la portada; `BreadcrumbList` en páginas internas; `NewsArticle` en noticias.
- **Redirecciones:** códigos 301, 302 y 308 registrados en la API; se preservan parámetros de consulta cuando el destino es interno.
- **Ciclos:** el portal no sigue más de cinco redirecciones internas antes de mostrar error.
- **Verificación de enlaces:** script que recorre el sitemap y los enlaces internos y reporta destinos rotos.
- **Sincronización:** el sitemap se revalida cuando cambia contenido o redirecciones.

### 4.13 Accesibilidad

- **WCAG 2.1 AA:** todas las rutas públicas cumplen los criterios aplicables.
- **Estructura:** un solo `h1` por página, jerarquía sin saltos, landmarks `header`, `nav`, `main` y `footer`.
- **Teclado:** toda acción es operable con teclado, con foco visible y sin trampas.
- **Saltar contenido:** el primer elemento enfocable es el enlace de salto al contenido principal.
- **Formularios:** etiqueta visible, instrucciones, `aria-describedby`, errores asociados y resumen de errores.
- **Anuncios:** cambios de resultados, errores y confirmaciones se anuncian con `aria-live`.
- **Tablas:** `caption`, encabezados y alcance; en móvil se evita el desplazamiento horizontal innecesario.
- **Movimiento:** se respeta `prefers-reduced-motion`; no hay movimiento automático.
- **Zoom:** el contenido es usable al 200 % y 400 % sin pérdida de información.
- **Contraste:** mínimo 4.5:1 para texto normal y 3:1 para texto grande y controles.
- **Diálogos:** manejo de foco, cierre con Escape y retorno al disparador.

### 4.14 Rendimiento

- **Render:** las páginas públicas se renderizan en servidor por defecto; los componentes cliente se limitan a interacción.
- **Caché:** las lecturas públicas usan caché con revalidación por evento.
- **Imágenes:** dimensiones explícitas, carga diferida fuera de la primera pantalla y formatos optimizados.
- **JavaScript:** no se cargan librerías de interfaz pesadas ni carruseles.
- **Objetivo de laboratorio:** Lighthouse en móvil con rendimiento mayor o igual a 90, accesibilidad igual a 100 y SEO mayor o igual a 95 en portada, Transparencia, noticias y PQRSD.

### 4.15 Errores y degradación

- **API no disponible:** la página muestra error con reintento y no queda en blanco.
- **Error de validación:** se muestran mensajes por campo y el foco va al primero.
- **Error de permisos:** una ruta administrativa no muestra contenido a usuarios sin sesión o sin permisos.
- **Solicitud fallida:** se muestra un identificador de solicitud cuando la API lo entrega.
- **Sin trazas:** producción no muestra nombres de tablas, rutas internas, stack ni mensajes técnicos.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### 5.1 Reglas ubicuas del portal

- **RF-4.00-01:** EL PORTAL DEBE presentar todas las páginas públicas en español de Colombia.
- **RF-4.00-02:** EL PORTAL DEBE mantener la barra GOV.CO, el encabezado, la navegación principal y el footer en todas las rutas públicas.
- **RF-4.00-03:** EL PORTAL DEBE exponer un enlace de salto al contenido principal como primer elemento enfocable.
- **RF-4.00-04:** EL PORTAL DEBE usar los datos publicados por la API como única fuente de contenido editorial.
- **RF-4.00-05:** EL PORTAL DEBE presentar las fechas en la zona horaria de Colombia.
- **RF-4.00-06:** EL PORTAL DEBE mostrar la fecha de publicación en cada contenido público.
- **RF-4.00-07:** EL PORTAL DEBE ordenar los listados públicos del más reciente al más antiguo.
- **RF-4.00-08:** EL PORTAL DEBE conservar los filtros y la página al navegar entre resultados.
- **RF-4.00-09:** EL PORTAL DEBE mostrar un estado vacío cuando una colección no tenga datos.
- **RF-4.00-10:** EL PORTAL DEBE mostrar un mensaje genérico con reintento cuando falle una fuente de datos.
- **RF-4.00-11:** EL PORTAL DEBE respetar `prefers-reduced-motion` en todas las transiciones.
- **RF-4.00-12:** EL PORTAL DEBE garantizar un solo `h1` por página y una jerarquía de encabezados sin saltos.
- **RF-4.00-13:** EL PORTAL DEBE usar HTML semántico antes que roles ARIA.
- **RF-4.00-14:** EL PORTAL DEBE marcar como decorativas las imágenes sin contenido informativo.
- **RF-4.00-15:** EL PORTAL DEBE abrir los enlaces externos con `rel="noopener noreferrer"` cuando usen una pestaña nueva.

<a id="t41"></a>

### 5.2 T4.1 — Layout GOV.CO y navegación accesible

#### Reglas ubicuas

- **RF-T4.1-01:** EL PORTAL DEBE mostrar la barra superior GOV.CO con un enlace al Portal Único del Estado.
- **RF-T4.1-02:** EL PORTAL DEBE mostrar el nombre de la entidad y el enlace de inicio en el encabezado.
- **RF-T4.1-03:** EL PORTAL DEBE mostrar el menú principal con las cinco secciones definidas en la arquitectura de información.
- **RF-T4.1-04:** EL PORTAL DEBE mostrar el footer con los datos de contacto, redes, políticas y enlaces obligatorios.
- **RF-T4.1-05:** EL PORTAL DEBE usar los nombres oficiales de Transparencia y Atención en títulos y etiquetas accesibles.
- **RF-T4.1-06:** EL PORTAL DEBE marcar la ruta activa con `aria-current="page"`.
- **RF-T4.1-07:** EL PORTAL DEBE mostrar migas de pan en las páginas internas.
- **RF-T4.1-08:** EL PORTAL DEBE omitir las migas de pan en la portada.
- **RF-T4.1-09:** EL PORTAL DEBE construir la navegación a partir de los menús publicados por la API.
- **RF-T4.1-10:** EL PORTAL DEBE mantener una navegación estructural de respaldo cuando la API no entregue menús.

#### Disparados por eventos

- **RF-T4.1-11:** CUANDO el usuario activa un submenú, EL PORTAL DEBE expandirlo y anunciar su estado.
- **RF-T4.1-12:** CUANDO el usuario presiona Escape dentro de un submenú, EL PORTAL DEBE cerrarlo y devolver el foco al disparador.
- **RF-T4.1-13:** CUANDO el usuario activa el menú móvil, EL PORTAL DEBE abrirlo y mover el foco al primer enlace.
- **RF-T4.1-14:** CUANDO el usuario cierra el menú móvil, EL PORTAL DEBE devolver el foco al botón que lo abrió.
- **RF-T4.1-15:** CUANDO el usuario navega con teclado por el menú, EL PORTAL DEBE permitir recorrer todos los enlaces sin trampas.

#### Basados en estado

- **RF-T4.1-16:** MIENTRAS el menú móvil está abierto, EL PORTAL DEBE impedir que el contenido de fondo reciba foco.
- **RF-T4.1-17:** MIENTRAS un dato de contacto no esté configurado, EL PORTAL DEBE omitir ese dato y mostrar el enlace a canales de atención.

#### Respuestas a errores y excepciones

- **RF-T4.1-18:** SI la consulta de menús falla, ENTONCES EL PORTAL DEBE renderizar la navegación estructural de respaldo.
- **RF-T4.1-19:** SI la consulta de configuración falla, ENTONCES EL PORTAL DEBE renderizar el footer con los datos disponibles y el enlace de contacto.
- **RF-T4.1-20:** SI un enlace de menú apunta a una ruta inexistente, ENTONCES EL PORTAL DEBE mostrar el 404 al activarlo.

<a id="t42"></a>

### 5.3 T4.2 — Cliente API, sesión y guardas

#### Reglas ubicuas

- **RF-T4.2-01:** EL PORTAL DEBE consumir la API mediante contratos compartidos y un cliente tipado.
- **RF-T4.2-02:** EL PORTAL DEBE usar la URL interna de la API en el servidor.
- **RF-T4.2-03:** EL PORTAL DEBE usar la ruta relativa `/api/v1` en el navegador.
- **RF-T4.2-04:** EL PORTAL DEBE reenviar la cookie de sesión en las lecturas de servidor que la requieran.
- **RF-T4.2-05:** EL PORTAL DEBE validar la sesión administrativa en el servidor antes de renderizar `/gestion`.
- **RF-T4.2-06:** EL PORTAL DEBE delegar la autorización de cada operación a la API.
- **RF-T4.2-07:** EL PORTAL DEBE almacenar el estado de sesión en cookies HttpOnly y no en almacenamiento del navegador.

#### Disparados por eventos

- **RF-T4.2-08:** CUANDO un usuario sin sesión solicita una ruta administrativa, EL PORTAL DEBE denegar el acceso sin renderizar contenido administrativo.
- **RF-T4.2-09:** CUANDO un usuario autenticado solicita una ruta administrativa, EL PORTAL DEBE validar la sesión y el estado de MFA antes de continuar.
- **RF-T4.2-10:** CUANDO la API responde 401 o 403 durante una lectura administrativa, EL PORTAL DEBE denegar el acceso y limpiar el estado de sesión visible.

#### Basados en estado

- **RF-T4.2-11:** MIENTRAS el usuario tenga MFA pendiente, EL PORTAL DEBE impedir el acceso a las rutas administrativas.
- **RF-T4.2-12:** MIENTRAS el usuario deba cambiar su contraseña, EL PORTAL DEBE impedir el acceso a las rutas administrativas.
- **RF-T4.2-13:** MIENTRAS la API no esté disponible durante la validación de sesión, EL PORTAL DEBE fallar cerrado y no mostrar contenido administrativo.

#### Respuestas a errores y excepciones

- **RF-T4.2-14:** SI la sesión no puede validarse, ENTONCES EL PORTAL DEBE redirigir al inicio sin exponer el motivo técnico.
- **RF-T4.2-15:** SI el contrato de respuesta no cumple el esquema, ENTONCES EL PORTAL DEBE mostrar un error de datos y registrar el identificador de solicitud.

<a id="t43"></a>

### 5.4 T4.3 — BFF de revalidación y manejo de errores

#### Reglas ubicuas

- **RF-T4.3-01:** EL PORTAL DEBE exponer un endpoint interno de revalidación para la API.
- **RF-T4.3-02:** EL PORTAL DEBE aceptar únicamente solicitudes de revalidación autenticadas con el secreto compartido.
- **RF-T4.3-03:** EL PORTAL DEBE aceptar únicamente rutas internas que comiencen con `/`.
- **RF-T4.3-04:** EL PORTAL DEBE rechazar rutas de API, BFF, panel administrativo y rutas con esquema externo.
- **RF-T4.3-05:** EL PORTAL DEBE invalidar la caché de contenido y del sitemap después de una revalidación válida.
- **RF-T4.3-06:** EL PORTAL DEBE exponer límites de error por segmento de ruta.
- **RF-T4.3-07:** EL PORTAL DEBE mostrar esqueletos accesibles durante la carga de una región.
- **RF-T4.3-08:** EL PORTAL DEBE mostrar estados vacíos accesibles cuando una región no tenga datos.
- **RF-T4.3-09:** EL PORTAL DEBE ofrecer reintento en los estados de error.
- **RF-T4.3-10:** EL PORTAL DEBE mostrar un identificador de solicitud cuando la API lo entregue.

#### Disparados por eventos

- **RF-T4.3-11:** CUANDO la API envía una lista válida de rutas, EL PORTAL DEBE revalidar cada ruta y responder con confirmación.
- **RF-T4.3-12:** CUANDO el usuario activa reintento, EL PORTAL DEBE volver a solicitar los datos de la región.
- **RF-T4.3-13:** CUANDO la revalidación termina, EL PORTAL DEBE registrar el resultado sin exponer secretos.

#### Respuestas a errores y excepciones

- **RF-T4.3-14:** SI el secreto falta o no coincide, ENTONCES EL PORTAL DEBE responder 401.
- **RF-T4.3-15:** SI el cuerpo no cumple el contrato, ENTONCES EL PORTAL DEBE responder 422 con detalles de validación.
- **RF-T4.3-16:** SI una ruta no es interna o está reservada, ENTONCES EL PORTAL DEBE responder 422 y no revalidar.
- **RF-T4.3-17:** SI la revalidación falla, ENTONCES EL PORTAL DEBE responder 500 sin exponer trazas.
- **RF-T4.3-18:** SI se intenta acceder al endpoint con un método distinto de POST, ENTONCES EL PORTAL DEBE responder 405.

<a id="t44"></a>

### 5.5 T4.4 — Páginas base, políticas, mapa del sitio y errores

#### Reglas ubicuas

- **RF-T4.4-01:** EL PORTAL DEBE publicar las páginas de términos y condiciones, privacidad, derechos de autor y accesibilidad.
- **RF-T4.4-02:** EL PORTAL DEBE publicar un mapa del sitio HTML enlazado desde el footer.
- **RF-T4.4-03:** EL PORTAL DEBE publicar una página 404 con buscador y navegación de recuperación.
- **RF-T4.4-04:** EL PORTAL DEBE publicar una página 500 con mensaje genérico y vías de contacto.
- **RF-T4.4-05:** EL PORTAL DEBE mostrar el contenido de políticas desde la API.
- **RF-T4.4-06:** EL PORTAL DEBE enlazar cada política desde el footer y desde el mapa del sitio.
- **RF-T4.4-07:** EL PORTAL DEBE incluir en el mapa del sitio las secciones principales, las 10 secciones de Transparencia, las políticas y las rutas de servicio.
- **RF-T4.4-08:** EL PORTAL DEBE responder 404 con el estado HTTP correspondiente.
- **RF-T4.4-09:** EL PORTAL DEBE mantener el layout público en las páginas de error.

#### Disparados por eventos

- **RF-T4.4-10:** CUANDO el usuario solicita una ruta inexistente, EL PORTAL DEBE mostrar la página 404.
- **RF-T4.4-11:** CUANDO el usuario activa un enlace del mapa del sitio, EL PORTAL DEBE navegar a la ruta canónica.

#### Basados en estado

- **RF-T4.4-12:** MIENTRAS una política no tenga contenido publicado, EL PORTAL DEBE mostrar un estado vacío con enlace a contacto.
- **RF-T4.4-13:** MIENTRAS una ruta de error se muestre, EL PORTAL DEBE mantener el enlace de salto y la navegación principal.

#### Respuestas a errores y excepciones

- **RF-T4.4-14:** SI la API falla al cargar una política, ENTONCES EL PORTAL DEBE mostrar el estado de error con reintento.
- **RF-T4.4-15:** SI el mapa del sitio no puede obtener una fuente, ENTONCES EL PORTAL DEBE mostrar las secciones estructurales y un aviso de contenido parcial.

<a id="t45"></a>

### 5.6 T4.5 — SEO, sitemap y JSON-LD

#### Reglas ubicuas

- **RF-T4.5-01:** EL PORTAL DEBE definir un título único y una descripción para cada página pública.
- **RF-T4.5-02:** EL PORTAL DEBE publicar una URL canónica absoluta en cada página.
- **RF-T4.5-03:** EL PORTAL DEBE publicar metadatos Open Graph y Twitter Card.
- **RF-T4.5-04:** EL PORTAL DEBE publicar `sitemap.xml` con las URLs canónicas publicadas.
- **RF-T4.5-05:** EL PORTAL DEBE excluir del sitemap el panel, la API, el BFF, la búsqueda, los filtros y el contenido programado o eliminado.
- **RF-T4.5-06:** EL PORTAL DEBE publicar `robots.txt` con las rutas públicas permitidas y las rutas privadas bloqueadas.
- **RF-T4.5-07:** EL PORTAL DEBE publicar `Organization` y `WebSite` en la portada.
- **RF-T4.5-08:** EL PORTAL DEBE publicar `BreadcrumbList` en las páginas internas.
- **RF-T4.5-09:** EL PORTAL DEBE publicar `NewsArticle` en el detalle de noticia.
- **RF-T4.5-10:** EL PORTAL DEBE serializar los datos estructurados como JSON válido.

#### Disparados por eventos

- **RF-T4.5-11:** CUANDO se revalida contenido, EL PORTAL DEBE actualizar el sitemap afectado.
- **RF-T4.5-12:** CUANDO una página no tiene descripción propia, EL PORTAL DEBE usar el resumen del contenido y luego la descripción institucional.

#### Basados en estado

- **RF-T4.5-13:** MIENTRAS una URL no tenga contenido publicado, EL PORTAL DEBE excluirla del sitemap.
- **RF-T4.5-14:** MIENTRAS una página sea un resultado de búsqueda o un filtro, EL PORTAL DEBE marcarla como no indexable.

#### Respuestas a errores y excepciones

- **RF-T4.5-15:** SI el sitemap no puede generarse, ENTONCES EL PORTAL DEBE responder 503 y no publicar un sitemap vacío.
- **RF-T4.5-16:** SI un dato estructurado no puede serializarse, ENTONCES EL PORTAL DEBE omitirlo sin romper la página.

<a id="t46"></a>

### 5.7 T4.6 — Portada

#### Reglas ubicuas

- **RF-T4.6-01:** EL PORTAL DEBE mostrar un mensaje institucional con el nombre de la entidad.
- **RF-T4.6-02:** EL PORTAL DEBE mostrar seis accesos rápidos a Transparencia, PQRSD, Datos abiertos, Rendición de cuentas, Portafolio y Canales de atención.
- **RF-T4.6-03:** EL PORTAL DEBE mostrar las últimas noticias publicadas.
- **RF-T4.6-04:** EL PORTAL DEBE mostrar proyectos y convenios recientes.
- **RF-T4.6-05:** EL PORTAL DEBE mostrar servicios y trámites aplicables.
- **RF-T4.6-06:** EL PORTAL DEBE mostrar datasets recientes.
- **RF-T4.6-07:** EL PORTAL DEBE mostrar los próximos eventos del calendario.
- **RF-T4.6-08:** EL PORTAL DEBE mostrar un acceso destacado a PQRSD.
- **RF-T4.6-09:** EL PORTAL DEBE evitar carruseles, tickers y movimiento automático.
- **RF-T4.6-10:** EL PORTAL DEBE mantener la portada usable cuando una de sus fuentes no responda.

#### Disparados por eventos

- **RF-T4.6-11:** CUANDO el usuario activa una tarjeta, EL PORTAL DEBE navegar a la URL canónica del contenido.

#### Basados en estado

- **RF-T4.6-12:** MIENTRAS un bloque no tenga datos, EL PORTAL DEBE mostrar su estado vacío sin ocultar los demás bloques.
- **RF-T4.6-13:** MIENTRAS existan eventos próximos, EL PORTAL DEBE ordenarlos del más cercano al más lejano.

#### Respuestas a errores y excepciones

- **RF-T4.6-14:** SI una fuente de la portada falla, ENTONCES EL PORTAL DEBE mostrar el error solo en el bloque afectado.
- **RF-T4.6-15:** SI una imagen de portada no tiene alternativa propia, ENTONCES EL PORTAL DEBE usar el título del contenido como texto alternativo.

<a id="t47"></a>

### 5.8 T4.7 — Institucional y galería

#### Reglas ubicuas

- **RF-T4.7-01:** EL PORTAL DEBE publicar Quiénes Somos, Misión y Visión, Objetivos específicos y MIPG.
- **RF-T4.7-02:** EL PORTAL DEBE enlazar la estructura orgánica a la sección canónica de Transparencia.
- **RF-T4.7-03:** EL PORTAL DEBE publicar una galería de publicaciones agrupada en cartillas, presentaciones y plegables.
- **RF-T4.7-04:** EL PORTAL DEBE publicar una galería de fotografías con álbumes.
- **RF-T4.7-05:** EL PORTAL DEBE mostrar en cada álbum el título, la descripción, las imágenes, el texto alternativo, el pie de foto y el crédito.
- **RF-T4.7-06:** EL PORTAL DEBE mostrar los documentos de la galería de publicaciones con tipo y fecha.
- **RF-T4.7-07:** EL PORTAL DEBE enlazar cada documento o álbum a su URL canónica.
- **RF-T4.7-08:** EL PORTAL DEBE mantener la navegación institucional en todas las subpáginas.

#### Disparados por eventos

- **RF-T4.7-09:** CUANDO el usuario activa una imagen de un álbum, EL PORTAL DEBE mostrar la vista ampliada accesible cuando exista.
- **RF-T4.7-10:** CUANDO el usuario cierra la vista ampliada, EL PORTAL DEBE devolver el foco a la imagen de origen.

#### Basados en estado

- **RF-T4.7-11:** MIENTRAS una página institucional no tenga contenido, EL PORTAL DEBE mostrar un estado vacío con enlace a contacto.
- **RF-T4.7-12:** MIENTRAS una galería no tenga elementos, EL PORTAL DEBE mostrar un estado vacío con enlace a Transparencia.

#### Respuestas a errores y excepciones

- **RF-T4.7-13:** SI una página institucional solicitada no está publicada, ENTONCES EL PORTAL DEBE responder 404.
- **RF-T4.7-14:** SI un álbum no existe, ENTONCES EL PORTAL DEBE responder 404.

<a id="t48"></a>

### 5.9 T4.8 — Transparencia y sus 10 secciones

#### Reglas ubicuas

- **RF-T4.8-01:** EL PORTAL DEBE mostrar las 10 secciones de Transparencia en el orden oficial.
- **RF-T4.8-02:** EL PORTAL DEBE mostrar en cada sección su nombre, descripción, número de ítems, ítems recientes y enlace.
- **RF-T4.8-03:** EL PORTAL DEBE mostrar en el detalle los ítems ordenados por fecha de publicación descendente.
- **RF-T4.8-04:** EL PORTAL DEBE mostrar para cada ítem título, tipo, fecha, resumen y enlace canónico.
- **RF-T4.8-05:** EL PORTAL DEBE mostrar la justificación jurídica de la sección 10.
- **RF-T4.8-06:** EL PORTAL DEBE ofrecer un enlace a la búsqueda con el filtro de la sección.
- **RF-T4.8-07:** EL PORTAL DEBE enlazar los ítems al contenido canónico sin replicar su cuerpo.
- **RF-T4.8-08:** EL PORTAL DEBE mostrar los 10 códigos de sección aunque alguno no tenga ítems.
- **RF-T4.8-09:** EL PORTAL DEBE mantener la URL `/transparencia` como entrada canónica de la sección.
- **RF-T4.8-10:** EL PORTAL DEBE usar el nombre oficial completo en el título y el `aria-label` de la sección.

#### Disparados por eventos

- **RF-T4.8-11:** CUANDO el usuario activa “buscar en esta sección”, EL PORTAL DEBE abrir la búsqueda con el filtro aplicado.
- **RF-T4.8-12:** CUANDO el usuario activa un ítem, EL PORTAL DEBE navegar a su URL canónica.

#### Basados en estado

- **RF-T4.8-13:** MIENTRAS una sección no tenga ítems, EL PORTAL DEBE mostrar un estado vacío con enlace a búsqueda y contacto.
- **RF-T4.8-14:** MIENTRAS una sección esté marcada como no aplicable, EL PORTAL DEBE mostrar la justificación y no un listado vacío.

#### Respuestas a errores y excepciones

- **RF-T4.8-15:** SI el código de sección no existe, ENTONCES EL PORTAL DEBE responder 404.
- **RF-T4.8-16:** SI la API de Transparencia falla, ENTONCES EL PORTAL DEBE mostrar el estado de error con reintento.

<a id="t49"></a>

### 5.10 T4.9 — Normatividad y contratación

#### Reglas ubicuas

- **RF-T4.9-01:** EL PORTAL DEBE listar las normas con tipo, número, año, epígrafe, fecha y estado de vigencia.
- **RF-T4.9-02:** EL PORTAL DEBE permitir filtrar normas por texto, tipo, año y estado de vigencia.
- **RF-T4.9-03:** EL PORTAL DEBE mostrar el detalle de la norma con entidad emisora, resumen, enlace oficial y archivo cuando exista.
- **RF-T4.9-04:** EL PORTAL DEBE listar los proyectos normativos con su periodo de comentarios y estado.
- **RF-T4.9-05:** EL PORTAL DEBE permitir comentar un proyecto normativo solo durante el periodo abierto.
- **RF-T4.9-06:** EL PORTAL DEBE mostrar únicamente los comentarios aprobados.
- **RF-T4.9-07:** EL PORTAL DEBE listar contratos y convenios con tipo, número, objeto, contratista, valor, fechas y estado.
- **RF-T4.9-08:** EL PORTAL DEBE permitir filtrar contratos por texto, tipo, estado y rango de fechas.
- **RF-T4.9-09:** EL PORTAL DEBE mostrar en el detalle del contrato los enlaces SECOP y los documentos contractuales.
- **RF-T4.9-10:** EL PORTAL DEBE publicar manuales y cuantías como documentos o páginas canónicas.
- **RF-T4.9-11:** EL PORTAL DEBE mantener la URL `/normatividad` y `/contratacion` como entradas canónicas de sus listados.

#### Disparados por eventos

- **RF-T4.9-12:** CUANDO el usuario envía un comentario válido, EL PORTAL DEBE confirmar la recepción y anunciar que será moderado.
- **RF-T4.9-13:** CUANDO el usuario envía un comentario fuera del periodo, EL PORTAL DEBE impedir el envío y explicar el motivo.

#### Basados en estado

- **RF-T4.9-14:** MIENTRAS un proyecto normativo esté cerrado, EL PORTAL DEBE mostrar el periodo y ocultar el formulario de comentarios.
- **RF-T4.9-15:** MIENTRAS no existan normas, contratos o proyectos, EL PORTAL DEBE mostrar el estado vacío correspondiente.

#### Respuestas a errores y excepciones

- **RF-T4.9-16:** SI el comentario no cumple las validaciones, ENTONCES EL PORTAL DEBE mostrar los errores por campo y enfocar el primero.
- **RF-T4.9-17:** SI la API rechaza el comentario por límite de uso, ENTONCES EL PORTAL DEBE informar la espera y permitir reintentar.
- **RF-T4.9-18:** SI un documento contractual no está disponible, ENTONCES EL PORTAL DEBE mostrar un mensaje y mantener el resto del detalle.

<a id="t410"></a>

### 5.11 T4.10 — Planeación, presupuesto, informes y datos abiertos

#### Reglas ubicuas

- **RF-T4.10-01:** EL PORTAL DEBE publicar una entrada de Planeación y Proyectos con acceso a planes, presupuesto, informes y proyectos.
- **RF-T4.10-02:** EL PORTAL DEBE listar planes con tipo, nombre, periodo, vigencia y archivo cuando exista.
- **RF-T4.10-03:** EL PORTAL DEBE listar presupuestos por año con total aprobado, total ejecutado y notas.
- **RF-T4.10-04:** EL PORTAL DEBE mostrar los ítems de presupuesto en una tabla con código, nombre, categoría, monto asignado y ejecutado.
- **RF-T4.10-05:** EL PORTAL DEBE listar informes con título, tipo, periodo, fecha y archivo.
- **RF-T4.10-06:** EL PORTAL DEBE listar proyectos con nombre, estado, fechas, presupuesto y enlace.
- **RF-T4.10-07:** EL PORTAL DEBE listar datasets con nombre, formatos, licencia, fecha y enlace a datos.gov.co.
- **RF-T4.10-08:** EL PORTAL DEBE mostrar los recursos de un dataset con nombre, formato, tamaño y enlace.
- **RF-T4.10-09:** EL PORTAL DEBE presentar los valores monetarios en pesos colombianos.
- **RF-T4.10-10:** EL PORTAL DEBE mostrar las tablas con `caption`, encabezados y alcance.
- **RF-T4.10-11:** EL PORTAL DEBE permitir filtrar planes por tipo y periodo.
- **RF-T4.10-12:** EL PORTAL DEBE permitir filtrar datasets por formato y año.

#### Disparados por eventos

- **RF-T4.10-13:** CUANDO el usuario activa una descarga, EL PORTAL DEBE solicitar el archivo al recurso canónico.

#### Basados en estado

- **RF-T4.10-14:** MIENTRAS un presupuesto no tenga ítems, EL PORTAL DEBE mostrar los totales y un estado vacío en la tabla.
- **RF-T4.10-15:** MIENTRAS un dataset no tenga recursos, EL PORTAL DEBE mostrar un estado vacío y el enlace a datos.gov.co.

#### Respuestas a errores y excepciones

- **RF-T4.10-16:** SI un archivo no está disponible, ENTONCES EL PORTAL DEBE mostrar un mensaje y conservar los metadatos.
- **RF-T4.10-17:** SI una fuente falla, ENTONCES EL PORTAL DEBE mostrar el error solo en la región afectada.

<a id="t411"></a>

### 5.12 T4.11 — Documentos y buscador

#### Reglas ubicuas

- **RF-T4.11-01:** EL PORTAL DEBE mostrar el detalle del documento con título, descripción, tipo, fecha, fuente, autor, versión, checksum, accesibilidad y secciones de Transparencia.
- **RF-T4.11-02:** EL PORTAL DEBE ofrecer la descarga del documento actual.
- **RF-T4.11-03:** EL PORTAL DEBE ofrecer la descarga de versiones anteriores cuando existan.
- **RF-T4.11-04:** EL PORTAL DEBE publicar una página de búsqueda con campo de texto y filtros.
- **RF-T4.11-05:** EL PORTAL DEBE exigir al menos dos caracteres o un filtro para consultar.
- **RF-T4.11-06:** EL PORTAL DEBE conservar los filtros en la URL.
- **RF-T4.11-07:** EL PORTAL DEBE mostrar el total de resultados y las facetas con conteos.
- **RF-T4.11-08:** EL PORTAL DEBE mostrar para cada resultado título, tipo, resumen, fecha, categoría, sección y enlace.
- **RF-T4.11-09:** EL PORTAL DEBE agrupar visualmente los resultados por tipo mediante pestañas o filtros.
- **RF-T4.11-10:** EL PORTAL DEBE paginar los resultados sin perder los filtros.
- **RF-T4.11-11:** EL PORTAL DEBE mostrar un estado inicial sin consultar la API.
- **RF-T4.11-12:** EL PORTAL DEBE mostrar un estado sin resultados con acciones para limpiar filtros.

#### Disparados por eventos

- **RF-T4.11-13:** CUANDO el usuario envía una búsqueda válida, EL PORTAL DEBE consultar la API y anunciar el número de resultados.
- **RF-T4.11-14:** CUANDO el usuario cambia una faceta, EL PORTAL DEBE actualizar la consulta y la URL.
- **RF-T4.11-15:** CUANDO el usuario limpia los filtros, EL PORTAL DEBE volver al estado inicial.

#### Basados en estado

- **RF-T4.11-16:** MIENTRAS la búsqueda está en curso, EL PORTAL DEBE mostrar carga sin bloquear el formulario.
- **RF-T4.11-17:** MIENTRAS la fecha inicial sea posterior a la final, EL PORTAL DEBE impedir la consulta y explicar el error.

#### Respuestas a errores y excepciones

- **RF-T4.11-18:** SI la búsqueda devuelve un error, ENTONCES EL PORTAL DEBE mostrar un mensaje con reintento y conservar los filtros.
- **RF-T4.11-19:** SI la API responde 429, ENTONCES EL PORTAL DEBE informar la espera sugerida.
- **RF-T4.11-20:** SI un documento solicitado no existe, ENTONCES EL PORTAL DEBE responder 404.

<a id="t412"></a>

### 5.13 T4.12 — Noticias

#### Reglas ubicuas

- **RF-T4.12-01:** EL PORTAL DEBE publicar el listado de noticias con paginación.
- **RF-T4.12-02:** EL PORTAL DEBE mostrar en cada noticia título, resumen, fecha, categoría, etiquetas e imagen.
- **RF-T4.12-03:** EL PORTAL DEBE publicar el detalle con cuerpo, autor, fuente, fecha, categorías y etiquetas.
- **RF-T4.12-04:** EL PORTAL DEBE publicar páginas de categoría y etiqueta por slug.
- **RF-T4.12-05:** EL PORTAL DEBE publicar un feed RSS de noticias.
- **RF-T4.12-06:** EL PORTAL DEBE publicar datos estructurados `NewsArticle` en el detalle.
- **RF-T4.12-07:** EL PORTAL DEBE usar el título de la noticia como alternativa de la imagen cuando no exista texto alternativo propio.
- **RF-T4.12-08:** EL PORTAL DEBE mostrar la noticia destacada en la portada cuando exista.
- **RF-T4.12-09:** EL PORTAL DEBE enlazar el feed RSS desde el listado y el footer.

#### Disparados por eventos

- **RF-T4.12-10:** CUANDO el usuario selecciona una categoría o etiqueta, EL PORTAL DEBE filtrar el listado y conservar la paginación.

#### Basados en estado

- **RF-T4.12-11:** MIENTRAS no existan noticias publicadas, EL PORTAL DEBE mostrar un estado vacío.
- **RF-T4.12-12:** MIENTRAS una noticia esté programada, EL PORTAL DEBE excluirla del listado, del RSS y del sitemap.

#### Respuestas a errores y excepciones

- **RF-T4.12-13:** SI una noticia no existe, ENTONCES EL PORTAL DEBE responder 404.
- **RF-T4.12-14:** SI el feed RSS no puede generarse, ENTONCES EL PORTAL DEBE responder 503 y registrar el fallo.
- **RF-T4.12-15:** SI la imagen de portada no está disponible, ENTONCES EL PORTAL DEBE mostrar un marcador accesible sin romper la tarjeta.

<a id="t413"></a>

### 5.14 T4.13 — Atención y Servicios + Participa

#### Reglas ubicuas

- **RF-T4.13-01:** EL PORTAL DEBE publicar la entrada de Atención y Servicios con canales, horarios, sede y enlaces de contacto.
- **RF-T4.13-02:** EL PORTAL DEBE enlazar el formulario PQRSD y la consulta de estado.
- **RF-T4.13-03:** EL PORTAL DEBE publicar la agenda de citas con próximos eventos y datos de contacto.
- **RF-T4.13-04:** EL PORTAL DEBE publicar preguntas frecuentes agrupadas por categoría.
- **RF-T4.13-05:** EL PORTAL DEBE publicar el portafolio de servicios y los trámites aplicables.
- **RF-T4.13-06:** EL PORTAL DEBE enlazar SUIT y el Portal Único del Estado cuando corresponda.
- **RF-T4.13-07:** EL PORTAL DEBE publicar la entrada de Participa con mecanismos, rendición de cuentas, consultas, foros e informes.
- **RF-T4.13-08:** EL PORTAL DEBE enlazar PQRSD desde Participa.
- **RF-T4.13-09:** EL PORTAL DEBE construir estas páginas con contenido CMS, eventos, FAQ, documentos y enlaces externos.
- **RF-T4.13-10:** EL PORTAL DEBE usar un acordeón accesible para las preguntas frecuentes.
- **RF-T4.13-11:** EL PORTAL DEBE mantener la navegación de Atención y Participa en todas sus subpáginas.

#### Disparados por eventos

- **RF-T4.13-12:** CUANDO el usuario expande una pregunta frecuente, EL PORTAL DEBE anunciar su estado y permitir cerrarla con teclado.
- **RF-T4.13-13:** CUANDO el usuario activa un enlace externo de trámite, EL PORTAL DEBE abrirlo con las advertencias de enlace externo.

#### Basados en estado

- **RF-T4.13-14:** MIENTRAS no existan eventos de citas, EL PORTAL DEBE mostrar los canales de contacto.
- **RF-T4.13-15:** MIENTRAS no existan preguntas frecuentes, EL PORTAL DEBE mostrar un estado vacío con enlace a PQRSD.

#### Respuestas a errores y excepciones

- **RF-T4.13-16:** SI una fuente de Atención o Participa falla, ENTONCES EL PORTAL DEBE mostrar el error solo en la región afectada.
- **RF-T4.13-17:** SI un enlace externo no está configurado, ENTONCES EL PORTAL DEBE omitirlo sin dejar un enlace vacío.

<a id="t414"></a>

### 5.15 T4.14 — PQRSD formulario y seguimiento

#### Reglas ubicuas

- **RF-T4.14-01:** EL PORTAL DEBE publicar el formulario PQRSD con las seis tipologías.
- **RF-T4.14-02:** EL PORTAL DEBE validar en cliente y servidor los campos del formulario.
- **RF-T4.14-03:** EL PORTAL DEBE exigir tipo, asunto, cuerpo y consentimiento.
- **RF-T4.14-04:** EL PORTAL DEBE exigir nombre y correo cuando la radicación no sea anónima.
- **RF-T4.14-05:** EL PORTAL DEBE ocultar y deshabilitar los datos personales cuando la radicación sea anónima.
- **RF-T4.14-06:** EL PORTAL DEBE permitir hasta tres adjuntos de 10 MB cada uno.
- **RF-T4.14-07:** EL PORTAL DEBE validar tipo, extensión, tamaño y firma de los adjuntos.
- **RF-T4.14-08:** EL PORTAL DEBE incluir un campo honeypot y un control de tiempo mínimo.
- **RF-T4.14-09:** EL PORTAL DEBE obtener el token CSRF antes de enviar el formulario.
- **RF-T4.14-10:** EL PORTAL DEBE mostrar el aviso de tratamiento de datos personales.
- **RF-T4.14-11:** EL PORTAL DEBE mostrar el radicado, el código de consulta, la fecha límite y el estado inicial al completar el envío.
- **RF-T4.14-12:** EL PORTAL DEBE publicar la consulta de estado por radicado y código.
- **RF-T4.14-13:** EL PORTAL DEBE mostrar estado, historial, respuesta y adjuntos en la consulta.
- **RF-T4.14-14:** EL PORTAL DEBE evitar registrar el código de consulta en la URL.
- **RF-T4.14-15:** EL PORTAL DEBE anunciar confirmaciones y errores con `aria-live`.

#### Disparados por eventos

- **RF-T4.14-16:** CUANDO el usuario envía un formulario válido, EL PORTAL DEBE deshabilitar el botón y evitar envíos duplicados.
- **RF-T4.14-17:** CUANDO el usuario envía un formulario inválido, EL PORTAL DEBE mostrar los errores por campo y enfocar el primero.
- **RF-T4.14-18:** CUANDO el usuario consulta un radicado válido, EL PORTAL DEBE mostrar la información pública de la solicitud.
- **RF-T4.14-19:** CUANDO el usuario consulta un radicado inexistente, EL PORTAL DEBE mostrar un mensaje genérico sin revelar la existencia.

#### Basados en estado

- **RF-T4.14-20:** MIENTRAS el formulario se está enviando, EL PORTAL DEBE mostrar `aria-busy` y conservar los datos.
- **RF-T4.14-21:** MIENTRAS el usuario haya alcanzado el límite de tres adjuntos, EL PORTAL DEBE impedir agregar más archivos.
- **RF-T4.14-22:** MIENTRAS un adjunto supere el límite, EL PORTAL DEBE rechazarlo antes del envío.

#### Respuestas a errores y excepciones

- **RF-T4.14-23:** SI el envío falla por red, ENTONCES EL PORTAL DEBE conservar lo diligenciado y ofrecer reintento.
- **RF-T4.14-24:** SI la API responde 429, ENTONCES EL PORTAL DEBE informar la espera y permitir reintentar.
- **RF-T4.14-25:** SI el token CSRF falla, ENTONCES EL PORTAL DEBE renovarlo una vez y reintentar el envío.
- **RF-T4.14-26:** SI la consulta no coincide con el código, ENTONCES EL PORTAL DEBE mostrar el mismo mensaje genérico que un radicado inexistente.

<a id="t415"></a>

### 5.16 T4.15 — Redirecciones 301 y validación de enlaces

#### Reglas ubicuas

- **RF-T4.15-01:** EL PORTAL DEBE resolver las redirecciones activas registradas en la API.
- **RF-T4.15-02:** EL PORTAL DEBE respetar el código 301, 302 o 308 registrado.
- **RF-T4.15-03:** EL PORTAL DEBE preservar los parámetros de consulta cuando el destino sea interno.
- **RF-T4.15-04:** EL PORTAL DEBE limitar el seguimiento a cinco redirecciones internas.
- **RF-T4.15-05:** EL PORTAL DEBE responder 404 cuando no exista contenido ni redirección.
- **RF-T4.15-06:** EL PORTAL DEBE excluir del sitemap las URLs que solo redirigen.
- **RF-T4.15-07:** EL PORTAL DEBE ofrecer un verificador de enlaces internos basado en el sitemap.
- **RF-T4.15-08:** EL PORTAL DEBE reportar enlaces rotos con URL de origen, destino y estado.
- **RF-T4.15-09:** EL PORTAL DEBE refrescar la caché de redirecciones en un plazo máximo de cinco minutos.

#### Disparados por eventos

- **RF-T4.15-10:** CUANDO una ruta coincide con una redirección activa, EL PORTAL DEBE responder con el código y el destino registrados.
- **RF-T4.15-11:** CUANDO el verificador encuentra un enlace roto, EL PORTAL DEBE incluirlo en el reporte de validación.

#### Basados en estado

- **RF-T4.15-12:** MIENTRAS una redirección apunte a una ruta inválida, EL PORTAL DEBE mostrar el 404 al destino.
- **RF-T4.15-13:** MIENTRAS el servicio de redirecciones no esté disponible, EL PORTAL DEBE mostrar un error con reintento y no un 404 falso.

#### Respuestas a errores y excepciones

- **RF-T4.15-14:** SI se detecta un ciclo de redirecciones, ENTONCES EL PORTAL DEBE detener el seguimiento y mostrar un error genérico.
- **RF-T4.15-15:** SI el verificador no puede leer el sitemap, ENTONCES EL PORTAL DEBE finalizar con error y un resumen legible.

## 6. Criterios de Aceptación

### 6.1 Criterios por tarea

- [ ] **T4.1:** todas las rutas públicas muestran barra GOV.CO, encabezado, menú, footer y enlace de salto; el menú funciona con teclado en escritorio y móvil.
- [ ] **T4.2:** el servidor consume la API con contratos y cookies; `/gestion` no renderiza contenido sin sesión válida y MFA.
- [ ] **T4.3:** el BFF revalida rutas válidas con el secreto correcto y rechaza secretos, cuerpos y rutas inválidas; las regiones tienen carga, vacío, error y reintento.
- [ ] **T4.4:** existen 404, 500, políticas y mapa del sitio; las rutas inexistentes responden 404 y las políticas se leen del CMS.
- [ ] **T4.5:** cada página tiene metadatos y canónica; el sitemap y `robots.txt` respetan las inclusiones y exclusiones; los JSON-LD son válidos.
- [ ] **T4.6:** la portada muestra los siete bloques definidos, sin carrusel, con estados vacíos y de error independientes.
- [ ] **T4.7:** las páginas institucionales, publicaciones y álbumes funcionan con sus estados vacíos y textos alternativos.
- [ ] **T4.8:** las 10 secciones se listan y detallan en orden cronológico; la sección 10 muestra su justificación y la búsqueda se filtra por sección.
- [ ] **T4.9:** normas, proyectos normativos, comentarios, contratos, convenios, SECOP, manuales y cuantías son navegables y filtrables.
- [ ] **T4.10:** planes, presupuesto, informes, proyectos y datasets se listan y detallan; las tablas son accesibles y los valores están en COP.
- [ ] **T4.11:** el detalle de documento y la búsqueda funcionan con filtros, facetas, paginación, estados y URL compartible.
- [ ] **T4.12:** noticias, categorías, etiquetas, RSS y JSON-LD funcionan; las noticias programadas no se publican.
- [ ] **T4.13:** Atención y Participa usan CMS, FAQ, eventos, documentos y enlaces externos, sin tablas nuevas.
- [ ] **T4.14:** el formulario PQRSD valida, adjunta, radica, muestra acuse y permite consultar el estado con radicado y código.
- [ ] **T4.15:** las redirecciones activas se consumen, el verificador reporta enlaces rotos y el sitemap solo contiene URLs canónicas.

### 6.2 Criterios de fase

- [ ] Todas las rutas públicas del árbol de navegación responden y son navegables por teclado.
- [ ] Las 10 secciones de Transparencia están publicadas y enlazadas desde el menú y el footer.
- [ ] La búsqueda institucional y la búsqueda en Transparencia devuelven resultados paginados y con facetas.
- [ ] El formulario PQRSD funciona en móvil, con adjuntos, acuse y consulta posterior.
- [ ] El portal no duplica contenido entre menús y usa URLs canónicas.
- [ ] `sitemap.xml`, `robots.txt`, RSS y JSON-LD son válidos y coherentes con el contenido publicado.
- [ ] Las redirecciones activas responden con su código y el verificador de enlaces no reporta destinos internos rotos.
- [ ] Las rutas principales pasan axe sin violaciones WCAG 2.1 AA.
- [ ] Lighthouse móvil cumple rendimiento mayor o igual a 90, accesibilidad igual a 100 y SEO mayor o igual a 95.
- [ ] Las pruebas unitarias, de componentes, accesibilidad y E2E de la fase pasan.
- [ ] No se agregaron tablas, dependencias de interfaz pesadas ni reglas de negocio en el frontend.
- [ ] La documentación de variables, rutas y prerrequisitos de prueba queda actualizada.

## 7. Dudas Abiertas / Pendientes

- [ ] [NECESITA ACLARACIÓN] Confirmar los slugs y textos definitivos de las páginas institucionales y de políticas; la entidad debe entregarlos o aprobar los fixtures.
- [ ] [NECESITA ACLARACIÓN] Confirmar la línea anticorrupción, el horario de atención y el segundo teléfono que se publicarán en el footer.
- [ ] [NECESITA ACLARACIÓN] Confirmar los enlaces oficiales de SUIT, SECOP, datos.gov.co y el sistema de citas.
- [ ] [NECESITA ACLARACIÓN] Confirmar si el logo institucional definitivo será vectorial o si se usa el PNG disponible.
- [ ] [NECESITA ACLARACIÓN] Confirmar el dominio público y la URL base para canónicas, sitemap y RSS.
- [ ] [NECESITA ACLARACIÓN] Confirmar el alcance del verificador de enlaces: solo enlaces internos o también externos con tiempo límite.
- [ ] [NECESITA ACLARACIÓN] Confirmar si las páginas de búsqueda deben quedar fuera de índices de motores.
- [ ] [NECESITA ACLARACIÓN] Confirmar la vigencia y el texto legal de las políticas de privacidad, términos y derechos de autor.
- [ ] [NECESITA ACLARACIÓN] Confirmar si se requiere una vista ampliada de imágenes en los álbumes o basta el enlace al archivo original.
