# Spec: Fase 2 — Modelo de datos completo

> Fase: 2 — Base de datos.
> Depende de: T1.4 — Entorno local y PostgreSQL; T1.7 — Bootstrap de la API; T2.1 — Esquema base, migraciones y seed.
> Entregable asociado: modelo de datos completo de contenido, información misional, PQRSD, búsqueda, integridad y catálogos.
> Cubre: revisión de T2.1 y ejecución de T2.2, T2.3, T2.4, T2.5 y T2.6.
> Fuente funcional: `Sitio Web.md` secciones 8.4, 8.7, 8.8, 8.5, 11, 12, 13, 14.6, 14.7 y 17.
> Marco técnico: `.specs/constitution.md` secciones 2, 3, 4, 6, 7, 8 y 10.
> Plan técnico: [fase-2-modelo-datos](./fase-2-modelo-datos.plan.md).
> Estado: implementada y validada. Evidencia: [fase-2-modelo-datos-validacion](./fase-2-modelo-datos-validacion.md).

## 1. Contexto y Objetivo

La Fase 1 dejó operativo el monorepo, la API, PostgreSQL local y el esquema base de autenticación y seguridad de T2.1. Sin embargo, el portal todavía no tiene dónde almacenar páginas, noticias, documentos, medios, menús, contenido misional ni PQRSD. Diseñar cada tabla por separado en tareas aisladas produciría convenciones contradictorias, relaciones incompletas e índices de búsqueda definidos tarde. Esta spec define el modelo de datos completo de la Fase 2 y su orden de construcción, de modo que T2.2 a T2.6 compartan identificadores, marcas de tiempo, borrado lógico, URLs canónicas, búsqueda y catálogos. No implementa endpoints, autenticación, carga de archivos, migración de contenido ni interfaz.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como integrante del equipo de desarrollo quiero un modelo de base de datos completo, coherente y verificable para que el portal público, el panel administrativo y los módulos misionales construyan sobre una única fuente de verdad sin duplicar reglas ni rehacer tablas.
- **Historias secundarias:**
  - Como administrador quiero publicar contenido directamente y conservar historial de documentos para operar el portal sin un flujo editorial complejo.
  - Como ciudadano quiero encontrar contenido por tipo, sección, fecha y categoría para acceder a la información pública.
  - Como gestor PQRSD quiero radicar, asignar y responder solicitudes con trazabilidad de estados para cumplir los plazos legales.
  - Como responsable de Transparencia quiero asociar contenidos a las 10 secciones obligatorias para evidenciar el cumplimiento normativo.
- **Aporta a:** T3.3 a T3.11, T4.6 a T4.15, T5.2 a T5.10, T6.1, T6.2 y T8.2.
- **Fuera de Alcance (Out of Scope):**
  - Endpoints de negocio, controladores, servicios y contratos HTTP; corresponden a la Fase 3.
  - Autenticación, sesiones, MFA y guardas; corresponden a T3.1 y ya tienen esquema en T2.1.
  - Carga de archivos, validación de firma binaria, miniaturas y descarga controlada; corresponden a T3.3.
  - Interfaz del portal público y del panel administrativo.
  - Migración del contenido del sitio anterior; corresponde a T6.1 y T6.2.
  - Revisiones de páginas y noticias y flujo editorial por aprobación; decisión de la entidad: publicación directa.
  - Búsqueda full-text expuesta por API; T2.5 prepara el esquema y T3.8 implementa el endpoint.
  - Notificaciones por correo, jobs y worker; corresponden a T3.9.
  - Cifrado de datos personales a nivel de infraestructura, backups, monitoreo y operación del VPS.
  - Workflows de CI, commits y publicación del repositorio.
  - Roles distintos de `admin`; decisión de la entidad: un único administrador con `system:all`.

## 3. Especificación de Estados de los Datos

Esta spec no produce interfaz de usuario. La matriz describe estados verificables de la base de datos.

- **Inicial / Por defecto:** PostgreSQL 18 disponible; T2.1 aplicado; tablas de contenido, misional y PQRSD inexistentes.
- **Migrando:** las migraciones se aplican en orden y no reportan éxito hasta terminar.
- **Sembrando:** los catálogos y fixtures se aplican dentro de una transacción.
- **Listo:** tablas, restricciones, índices, triggers y catálogos existen; el readiness responde 200.
- **Sin Datos (Empty):** catálogos del sistema presentes; contenido, información misional y PQRSD vacíos.
- **Datos Existentes:** una segunda ejecución del seed no duplica catálogos ni fixtures.
- **Publicado:** el contenido existe, no tiene `deleted_at` y aparece en listados y búsqueda.
- **Eliminado lógicamente:** el contenido conserva sus filas, tiene `deleted_at` y no aparece en listados ni búsqueda.
- **Degradado:** PostgreSQL no responde; liveness 200 y readiness 503.
- **Error:** una migración, seed, restricción o prueba de integración falla con código distinto de cero y mensaje accionable.

## 4. Requerimientos de Datos y Validaciones

Estructuras conceptuales; tipos, columnas e índices exactos se definen en el plan técnico.

### 4.1 Convenciones globales

- **Identificadores:** Obligatorios. UUID v7 generado por PostgreSQL 18.
- **Marcas de tiempo:** Obligatorias. `created_at` y `updated_at` en todas las tablas de contenido, misional, PQRSD y auxiliares, en UTC.
- **Borrado lógico:** Obligatorio en tablas de contenido y auxiliares mediante `deleted_at`; prohibido en autenticación, seguridad, auditoría e intentos de acceso.
- **Slugs:** Obligatorios y únicos por tipo de contenido en páginas, noticias, categorías, etiquetas, documentos, galerías, eventos, normas, contratos, proyectos, planes, informes y datasets.
- **URLs canónicas:** Obligatorias y únicas a nivel global entre tipos de contenido y redirecciones.
- **Cuerpo enriquecido:** Obligatorio como HTML saneado en páginas, noticias, eventos, FAQ y descripciones de proyectos.
- **Texto plano:** Obligatorio junto al HTML para listados y búsqueda.
- **Medios:** Obligatorios como registro central de binarios con ruta, nombre original, MIME, extensión, tamaño, checksum y tipo.
- **Documentos:** Obligatorios con título, descripción, fecha de publicación y al menos una versión.
- **Versiones de documento:** Obligatorias con número incremental, medio y checksum.
- **Secciones de Transparencia:** Obligatorias como catálogo fijo de 10 registros con código, nombre, orden y base legal.
- **Asociación a Transparencia:** Obligatoria mediante relación polimórfica entre sección y contenido.
- **Presupuesto:** Obligatorio con rubros normalizados por código, nombre, valor asignado y valor ejecutado.
- **PQRSD:** Obligatoria con radicado único, código de consulta, tipología, estado, plazo y datos de contacto opcionales para denuncias anónimas.
- **Retención PQRSD:** Configurable; por defecto 5 años. A confirmar por la entidad.
- **Búsqueda:** Obligatoria en tabla central con tipo, identificador, título, resumen, texto, URL, sección, fecha, categoría y etiquetas.
- **Catálogos:** Obligatorios e idempotentes: rol `admin`, permiso `system:all`, 10 secciones de Transparencia y configuración inicial.
- **Fixtures:** Obligatorios solo en desarrollo y pruebas; prohibidos en producción.

### 4.2 Reglas de validación

- Un identificador primario es UUID v7 y no se reutiliza.
- Un slug no se repite dentro del mismo tipo de contenido.
- Una URL canónica no se repite entre tipos de contenido ni redirecciones.
- Una URL eliminada lógicamente no se reutiliza.
- Una imagen informativa no puede registrarse sin texto alternativo.
- Un documento no puede publicarse sin título, descripción y fecha.
- Un checksum de documento repetido genera advertencia de duplicado.
- Una redirección interna debe apuntar a una URL registrada.
- Un menú pertenece a una ubicación válida.
- Un ítem de menú no puede ser padre de sí mismo.
- Una noticia tiene al menos una categoría.
- Un evento no puede terminar antes de iniciar.
- Un rubro de presupuesto no se repite dentro del mismo año.
- Una PQRSD anónima no almacena nombre, documento, correo, teléfono ni dirección.
- Una PQRSD cerrada registra fecha de cierre.
- Una sección de Transparencia no se repite por código ni por orden.
- Un recurso de dataset tiene archivo o enlace, no ambos vacíos.
- Las tablas de auditoría no se actualizan ni eliminan.
- Las fechas se almacenan en UTC.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### 5.1 Reglas Ubicuas (Siempre activas)

- **RF-F2-01:** LA BASE DE DATOS DEBE ser la única fuente de verdad del contenido, la información misional y las PQRSD.
- **RF-F2-02:** SOLO LA API DEBE tener acceso directo a PostgreSQL.
- **RF-F2-03:** TODA TABLA DE CONTENIDO, MISIONAL, PQRSD Y AUXILIAR DEBE incluir `created_at` y `updated_at` en UTC.
- **RF-F2-04:** TODA CLAVE PRIMARIA DE RECURSO DEBE ser UUID v7.
- **RF-F2-05:** TODA TABLA DE CONTENIDO Y AUXILIAR DEBE incluir `deleted_at` para borrado lógico.
- **RF-F2-06:** NINGÚN CONTENIDO PUBLICADO DEBE eliminarse físicamente.
- **RF-F2-07:** TODA URL CANÓNICA DEBE ser única a nivel global entre tipos de contenido y redirecciones.
- **RF-F2-08:** TODO CUERPO ENRIQUECIDO DEBE almacenarse como HTML saneado.
- **RF-F2-09:** TODO CUERPO ENRIQUECIDO DEBE tener una versión en texto plano para búsqueda.
- **RF-F2-10:** TODO BINARIO DEBE registrarse en `media` con ruta, MIME, tamaño, checksum y tipo.
- **RF-F2-11:** TODO DOCUMENTO PÚBLICO DEBE conservar versiones con checksum.
- **RF-F2-12:** LOS LOGS NO DEBEN contener contraseñas, tokens, secretos ni datos personales sensibles.
- **RF-F2-13:** LAS MIGRACIONES DEBEN estar versionadas y aplicarse solo con comando explícito.
- **RF-F2-14:** EL SEED DE CATÁLOGOS Y FIXTURES DEBE ser idempotente.
- **RF-F2-15:** LA API NO DEBE aplicar migraciones ni seed al arrancar.
- **RF-F2-16:** EL ADMINISTRADOR DEBE conservar el permiso global `system:all`.
- **RF-F2-17:** LAS PRUEBAS UNITARIAS NO DEBEN requerir PostgreSQL.
- **RF-F2-18:** LAS PRUEBAS DE INTEGRACIÓN DEBEN usar `cpgmae_test` con transacciones revertidas.
- **RF-F2-19:** NO SE DEBE crear commit ni push sin autorización explícita.
- **RF-F2-20:** TODA TABLA CON `updated_at` DEBE tener el trigger `set_updated_at`.
- **RF-F2-21:** LAS TABLAS DE AUTENTICACIÓN, SEGURIDAD Y AUDITORÍA NO DEBEN usar borrado lógico.

<a id="t22"></a>
### 5.2 T2.2 — Contenido

#### Disparados por Eventos

- **RF-F2-22:** CUANDO se crea una página, EL SISTEMA DEBE registrar su URL canónica.
- **RF-F2-23:** CUANDO se crea una noticia, EL SISTEMA DEBE registrar su URL canónica.
- **RF-F2-24:** CUANDO se crea una noticia, EL SISTEMA DEBE asociarla a una o más categorías.
- **RF-F2-25:** CUANDO se crea una noticia, EL SISTEMA DEBE permitir asociarle cero o más etiquetas.
- **RF-F2-26:** CUANDO se registra una imagen informativa, EL SISTEMA DEBE exigir texto alternativo.
- **RF-F2-27:** CUANDO se crea un documento, EL SISTEMA DEBE registrar su medio y checksum.
- **RF-F2-28:** CUANDO se registra una nueva versión de documento, EL SISTEMA DEBE conservar la versión anterior.
- **RF-F2-29:** CUANDO cambia la URL de un contenido existente, EL SISTEMA DEBE crear una redirección 301.
- **RF-F2-30:** CUANDO se registra una redirección, EL SISTEMA DEBE registrar su URL origen en `url_registry`.
- **RF-F2-31:** CUANDO se elimina lógicamente un contenido, EL SISTEMA DEBE marcar `deleted_at` y conservar sus filas.
- **RF-F2-32:** CUANDO se crea una galería, EL SISTEMA DEBE permitir ordenar sus elementos.
- **RF-F2-33:** CUANDO se crea un menú, EL SISTEMA DEBE asociarlo a una ubicación.
- **RF-F2-34:** CUANDO se crea un ítem de menú, EL SISTEMA DEBE permitir jerarquía mediante un padre.
- **RF-F2-35:** CUANDO se crea un ítem de menú, EL SISTEMA DEBE permitir ordenarlo.
- **RF-F2-36:** CUANDO se guarda una configuración, EL SISTEMA DEBE usar una clave única y un ámbito.
- **RF-F2-37:** CUANDO se crea un evento, EL SISTEMA DEBE registrar inicio y fin.
- **RF-F2-38:** CUANDO se crea un evento, EL SISTEMA DEBE registrar si es de todo el día.
- **RF-F2-39:** CUANDO se registra una FAQ, EL SISTEMA DEBE asociarla a una categoría.
- **RF-F2-40:** CUANDO se registra una FAQ, EL SISTEMA DEBE permitir ordenarla.

#### Basados en Estado

- **RF-F2-41:** MIENTRAS un documento tenga versiones, LA VERSIÓN VIGENTE DEBE ser la de mayor número.
- **RF-F2-42:** MIENTRAS un contenido tenga `deleted_at`, NO DEBE aparecer en listados públicos.
- **RF-F2-43:** MIENTRAS un contenido tenga `deleted_at`, NO DEBE aparecer en búsqueda.
- **RF-F2-44:** MIENTRAS una clave natural esté eliminada lógicamente, NO DEBE reutilizarse.

#### Errores y Excepciones

- **RF-F2-45:** SI una URL canónica ya existe, ENTONCES EL SISTEMA DEBE rechazar la operación con un conflicto.
- **RF-F2-46:** SI falta el texto alternativo de una imagen informativa, ENTONCES EL SISTEMA DEBE rechazar el registro.
- **RF-F2-47:** SI un documento no tiene título, descripción o fecha, ENTONCES EL SISTEMA DEBE rechazar la publicación.
- **RF-F2-48:** SI un checksum de documento ya existe, ENTONCES EL SISTEMA DEBE advertir el duplicado.
- **RF-F2-49:** SI una redirección interna apunta a una URL no registrada, ENTONCES EL SISTEMA DEBE rechazarla.
- **RF-F2-50:** SI un evento termina antes de iniciar, ENTONCES EL SISTEMA DEBE rechazarlo.
- **RF-F2-51:** SI un ítem de menú se declara padre de sí mismo, ENTONCES EL SISTEMA DEBE rechazarlo.

<a id="t23"></a>
### 5.3 T2.3 — Información misional

#### Disparados por Eventos

- **RF-F2-52:** CUANDO se crea una norma, EL SISTEMA DEBE registrar tipo, número, año, entidad, vigencia y documento.
- **RF-F2-53:** CUANDO se crea un contrato o convenio, EL SISTEMA DEBE registrar número, objeto, contratista, valor, fechas, estado y enlace SECOP.
- **RF-F2-54:** CUANDO se asocia un documento contractual, EL SISTEMA DEBE vincularlo a su contrato.
- **RF-F2-55:** CUANDO se registra un presupuesto, EL SISTEMA DEBE normalizar sus rubros por código.
- **RF-F2-56:** CUANDO se asocia un contenido a una sección de Transparencia, EL SISTEMA DEBE registrar una relación polimórfica.
- **RF-F2-57:** CUANDO se registra un dataset, EL SISTEMA DEBE registrar formatos, licencia y enlace a datos.gov.co.
- **RF-F2-58:** CUANDO se registra un recurso de dataset, EL SISTEMA DEBE vincularlo a su dataset o a un medio.

#### Basados en Estado

- **RF-F2-59:** MIENTRAS una sección de Transparencia exista, SUS CONTENIDOS DEBEN consultarse desde `transparency_items`.
- **RF-F2-60:** MIENTRAS una norma esté derogada, EL SISTEMA DEBE conservarla y mostrar su estado de vigencia.

#### Errores y Excepciones

- **RF-F2-61:** SI se repite un rubro dentro del mismo presupuesto, ENTONCES EL SISTEMA DEBE rechazarlo.
- **RF-F2-62:** SI un recurso de dataset no tiene archivo ni enlace, ENTONCES EL SISTEMA DEBE rechazarlo.
- **RF-F2-63:** SI una sección de Transparencia repite código u orden, ENTONCES EL SISTEMA DEBE rechazarla.

<a id="t24"></a>
### 5.4 T2.4 — PQRSD

#### Disparados por Eventos

- **RF-F2-64:** CUANDO se radica una PQRSD, EL SISTEMA DEBE generar un radicado secuencial por año.
- **RF-F2-65:** CUANDO se radica una PQRSD, EL SISTEMA DEBE generar un código de consulta.
- **RF-F2-66:** CUANDO se radica una PQRSD anónima, EL SISTEMA DEBE omitir los datos identificables del solicitante.
- **RF-F2-67:** CUANDO cambia el estado de una PQRSD, EL SISTEMA DEBE registrar el historial.
- **RF-F2-68:** CUANDO se asigna una PQRSD, EL SISTEMA DEBE registrar responsable y fecha.
- **RF-F2-69:** CUANDO se adjunta un archivo a una PQRSD, EL SISTEMA DEBE vincularlo a su medio.
- **RF-F2-70:** CUANDO se cierra una PQRSD, EL SISTEMA DEBE registrar la fecha de cierre.
- **RF-F2-71:** CUANDO se genera un reporte PQRSD, EL SISTEMA DEBE registrar periodo y totales.

#### Basados en Estado

- **RF-F2-72:** MIENTRAS una PQRSD esté vencida, EL SISTEMA DEBE marcarla como vencida en los reportes.
- **RF-F2-73:** MIENTRAS una PQRSD esté cerrada, EL SISTEMA DEBE conservarla según la retención configurada.
- **RF-F2-74:** MIENTRAS la retención PQRSD expire, EL SISTEMA DEBE anonimizar los datos personales.

#### Errores y Excepciones

- **RF-F2-75:** SI el radicado no puede generarse de forma única, ENTONCES LA TRANSACCIÓN DEBE revertirse.
- **RF-F2-76:** SI se consulta una PQRSD sin código válido, ENTONCES EL SISTEMA NO DEBE exponer datos personales.
- **RF-F2-77:** SI falta un campo obligatorio de la PQRSD, ENTONCES EL SISTEMA DEBE rechazar la radicación.

<a id="t25"></a>
### 5.5 T2.5 — Búsqueda e integridad

#### Disparados por Eventos

- **RF-F2-78:** CUANDO se crea o actualiza contenido indexable, EL SISTEMA DEBE sincronizar `search_documents`.
- **RF-F2-79:** CUANDO se elimina lógicamente contenido, EL SISTEMA DEBE retirarlo de `search_documents`.
- **RF-F2-80:** CUANDO se inserta una URL canónica duplicada, LA BASE DE DATOS DEBE rechazarla.
- **RF-F2-81:** CUANDO se actualiza una fila con `updated_at`, EL TRIGGER DEBE actualizar la marca de tiempo.

#### Basados en Estado

- **RF-F2-82:** MIENTRAS exista `search_documents`, SUS CONSULTAS DEBEN filtrar por tipo, sección, fecha y categoría.
- **RF-F2-83:** MIENTRAS exista una redirección, SU URL DEBE permanecer reservada en `url_registry`.

#### Errores y Excepciones

- **RF-F2-84:** SI falta `pg_trgm` o `unaccent`, ENTONCES LA MIGRACIÓN DEBE fallar indicando el requisito.
- **RF-F2-85:** SI se intenta actualizar o eliminar un registro de auditoría, LA BASE DE DATOS DEBE rechazarlo.
- **RF-F2-86:** SI falta una referencia foránea obligatoria, ENTONCES LA BASE DE DATOS DEBE rechazar la fila.
- **RF-F2-87:** SI una migración falla, ENTONCES EL COMANDO DEBE terminar con código distinto de cero.
- **RF-F2-88:** SI el seed falla, ENTONCES LA TRANSACCIÓN DEBE revertirse completa.

<a id="t26"></a>
### 5.6 T2.6 — Catálogos y seeds

- **RF-F2-89:** EL SEED DE CATÁLOGOS DEBE crear el rol `admin` y el permiso `system:all` sin duplicarlos.
- **RF-F2-90:** EL SEED DE CATÁLOGOS DEBE crear exactamente las 10 secciones de Transparencia.
- **RF-F2-91:** EL SEED DE CATÁLOGOS DEBE crear la configuración inicial del sitio.
- **RF-F2-92:** EL SEED DE FIXTURES DEBE ejecutarse solo en desarrollo y pruebas.
- **RF-F2-93:** SI se intenta sembrar fixtures en producción, ENTONCES EL COMANDO DEBE rechazarlo.
- **RF-F2-94:** CUANDO se ejecuta el seed dos veces, EL SISTEMA DEBE conservar el mismo número de registros de catálogo.

### 5.7 Funciones Opcionales / Condicionales

- **RF-F2-95:** DONDE un contenido tenga categoría, EL SISTEMA DEBE permitir filtrar por ella.
- **RF-F2-96:** DONDE un menú sea interno, EL SISTEMA DEBE validar que la URL apunte a una ruta canónica registrada.
- **RF-F2-97:** DONDE un evento tenga enlace virtual, EL SISTEMA DEBE almacenarlo como URL externa.
- **RF-F2-98:** DONDE un dataset tenga recursos, EL SISTEMA DEBE permitir archivos o enlaces.
- **RF-F2-99:** DONDE se configure la retención PQRSD, EL SISTEMA DEBE aplicarla al proceso de anonimización.
- **RF-F2-100:** DONDE se requiera inspección de la base, DEBE existir el comando de estudio de Drizzle Kit.
- **RF-F2-101:** DONDE se agregue un tipo de contenido indexable, DEBE registrarse en `search_documents`.

## 6. Criterios de Aceptación

<a id="t21"></a>
### 6.1 Revisión de T2.1

- [ ] Se confirma que las once tablas de T2.1, sus triggers, restricciones y readiness siguen vigentes.
- [ ] Se confirma que T2.1 no requiere cambios estructurales o se registra la migración correctiva.
- [ ] El rol `admin` y el permiso `system:all` siguen siendo el único catálogo del sistema.
- [ ] La decisión de publicación directa y borrado lógico no altera las tablas de autenticación ni auditoría.

### 6.2 T2.2 — Contenido

- [ ] Existen `pages`, `news`, `news_categories`, `news_tags`, `news_category_links`, `news_tag_links`, `media`, `documents`, `document_versions`, `galleries`, `gallery_items`, `menus`, `menu_items`, `redirects`, `settings`, `events` y `faqs`.
- [ ] No existen tablas de revisiones de páginas ni de noticias.
- [ ] Una noticia puede asociarse a varias categorías y varias etiquetas.
- [ ] Una imagen informativa no se registra sin texto alternativo.
- [ ] Un documento con varias versiones conserva la vigente con el mayor número.
- [ ] El cambio de URL genera una redirección 301 y reserva la URL origen.
- [ ] El borrado lógico conserva las filas y excluye el contenido de listados y búsqueda.
- [ ] Los ítems de menú soportan jerarquía, ubicación y orden.

### 6.3 T2.3 — Información misional

- [ ] Existen `norms`, `norm_comments`, `contracts`, `contract_documents`, `projects`, `plans`, `reports`, `budgets`, `budget_items`, `transparency_sections`, `transparency_items`, `datasets` y `dataset_resources`.
- [ ] Las normas registran tipo, número, año, entidad, vigencia y documento.
- [ ] Los contratos registran número, objeto, contratista, valor, fechas, estado y enlace SECOP.
- [ ] Los presupuestos tienen rubros normalizados por código y año.
- [ ] Un contenido puede asociarse a una sección de Transparencia sin duplicar la relación.
- [ ] Los datasets registran formatos, licencia y enlace a datos.gov.co.
- [ ] Las 10 secciones de Transparencia tienen código, orden y base legal.

### 6.4 T2.4 — PQRSD

- [ ] Existen `pqrsd_requests`, `pqrsd_messages`, `pqrsd_attachments`, `pqrsd_status_history`, `pqrsd_assignments` y `pqrsd_reports`.
- [ ] El radicado es único y secuencial por año.
- [ ] Cada PQRSD tiene un código de consulta único.
- [ ] Una PQRSD anónima no almacena datos identificables.
- [ ] Cada cambio de estado registra historial.
- [ ] Las asignaciones y adjuntos quedan vinculados a la solicitud.
- [ ] El cierre registra fecha y los reportes registran periodo y totales.

### 6.5 T2.5 — Búsqueda e integridad

- [ ] Existen `search_documents` y `url_registry`.
- [ ] Las extensiones `pg_trgm` y `unaccent` están disponibles.
- [ ] `search_documents` tiene vector de búsqueda e índices por tipo, sección, fecha y categoría.
- [ ] Los triggers sincronizan altas, cambios y borrados lógicos.
- [ ] `url_registry` rechaza URLs duplicadas entre contenido y redirecciones.
- [ ] Las pruebas de integración cubren unicidad, triggers y búsqueda.

### 6.6 T2.6 — Catálogos y seeds

- [ ] El seed crea admin, `system:all`, 10 secciones de Transparencia y configuración inicial.
- [ ] Una segunda ejecución no duplica registros.
- [ ] Los fixtures solo se siembran en desarrollo y pruebas.
- [ ] El seed falla y revierte si se intenta ejecutar fixtures en producción.

### 6.7 Transversales

- [ ] Las migraciones se aplican con comando explícito y terminan con código cero.
- [ ] Las pruebas unitarias no requieren PostgreSQL.
- [ ] Las pruebas de integración usan `cpgmae_test` y revierten cada prueba.
- [ ] La cobertura global se mantiene igual o superior al 80 %.
- [ ] No se creó ningún commit ni push durante la implementación.
- [ ] La documentación de comandos, migraciones y seeds está actualizada.

## 7. Dudas Abiertas / Pendientes

- [ ] [NECESITA ACLARACIÓN] Periodo de retención PQRSD por defecto: se propone 5 años y anonimización al vencer.
- [ ] [NECESITA ACLARACIÓN] Alcance exacto de `norm_comments`: se propone comentarios a proyectos normativos con autor, correo, cuerpo, periodo y documento.
- [ ] [NECESITA ACLARACIÓN] Confirmar que eventos, FAQ y datasets entran en la búsqueda global además de páginas, noticias, documentos, normas, contratos y proyectos.
- [ ] [NECESITA ACLARACIÓN] Confirmar que `deleted_at` aplica a `settings` y que su clave puede reutilizarse solo cuando la fila eliminada se purgue.
- [ ] [NECESITA ACLARACIÓN] Confirmar la política de purga física de filas eliminadas lógicamente y su plazo.
