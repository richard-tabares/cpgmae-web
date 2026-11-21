# Spec: Fase 3 — API / Backend

> Fase: 3 — API / Backend.
> Depende de: T1.7 — Bootstrap de la API; T1.8 — Archivos y almacenamiento; T2.1 a T2.6 — Esquema, migraciones, búsqueda y catálogos; T3.1 — Better Auth, RBAC y MFA.
> Entregable asociado: API de negocio completa, segura, documentada y con pruebas.
> Cubre: T3.2 a T3.13. T3.1 y T3.12 conservan sus documentos y se referencian desde este maestro.
> Fuente funcional: `Sitio Web.md` secciones 8.5 a 8.9, 10, 11.2, 12, 13, 14, 16 y 19.
> Marco técnico: `.specs/constitution.md` secciones 2, 3, 4, 6, 7, 8, 9 y 10.
> Plan técnico: [fase-3-api-backend](./fase-3-api-backend.plan.md).
> Estado: planificada.

## 1. Contexto y Objetivo

La Fase 2 dejó el modelo de datos completo y la Fase 3 inició con T3.1, que autentica, autoriza y protege la API. Sin embargo, todavía no existen endpoints de negocio: no se pueden gestionar usuarios y roles, cargar archivos, publicar contenido, mantener información misional, buscar, radicar PQRSD ni operar la bandeja administrativa. Construir cada módulo por separado sin un contrato común produciría rutas inconsistentes, permisos contradictorios, errores con formatos distintos, validaciones duplicadas y búsquedas incompletas. Esta spec define el comportamiento completo de la API de la Fase 3, su orden de construcción y los criterios verificables para que el portal público y el panel administrativo consuman una única API coherente. No implementa interfaz web, migración de contenido ni operación de infraestructura.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador del portal quiero gestionar usuarios, archivos, contenido, información misional y PQRSD desde una API segura y consistente para operar el sitio sin intervención técnica.
- **Historias secundarias:**
  - Como ciudadano quiero radicar una PQRSD, recibir un radicado y consultar su estado con un código para ejercer mis derechos sin acudir presencialmente.
  - Como ciudadano quiero buscar información pública por texto, tipo, sección, categoría y fecha para encontrar lo que necesito.
  - Como responsable de Transparencia quiero mantener las 10 secciones y sus evidencias para cumplir la Resolución 1519.
  - Como responsable de seguridad quiero que cada endpoint valide sesión, permiso, origen, CSRF, límites y datos de entrada para reducir el riesgo de abuso.
  - Como equipo de desarrollo quiero contratos compartidos y OpenAPI para que frontend, backend y pruebas hablen el mismo lenguaje.
- **Aporta a:** T4.2 a T4.15, T5.1 a T5.10, T6.1 a T6.3, T7.2 y T8.2.
- **Fuera de Alcance (Out of Scope):**
  - Interfaz del portal público y del panel administrativo; corresponden a las fases 4 y 5.
  - Migración del contenido del sitio anterior; corresponde a T6.1 y T6.2.
  - Foros, consultas ciudadanas y mecanismos de participación con tablas propias; se cubren con páginas, FAQ, eventos y comentarios normativos.
  - Cuentas públicas, registro de visitantes, inicio de sesión social, passkeys, magic links e impersonación.
  - Carga de video y audio; la primera versión solo admite imágenes, PDF y documentos de Office.
  - SMTP y Nodemailer; el correo transaccional usa Resend en T3.9.
  - CORS, TLS, HSTS, WAF, backups, monitoreo y hardening de infraestructura; los gestiona la entidad.
  - Rate limiting distribuido; la primera versión asume una sola instancia de API.
  - SAST, DAST, pruebas de penetración y escaneo de dependencias; corresponden a T7.2.
  - Sitemap, robots.txt, JSON-LD y metadatos del frontend; corresponden a T4.5.
  - Sincronización de contenido en tiempo real; la revalidación es por evento y por tarea programada.
  - Workflows de CI, commits y publicación del repositorio.

## 3. Especificación de Estados de la API

Esta spec no produce interfaz de usuario. La matriz describe estados verificables de la API.

- **Inicial / Por defecto:** el visitante es anónimo; solo puede consultar contenido publicado, buscar y radicar o consultar PQRSD.
- **Autenticado:** el administrador tiene sesión válida y MFA verificado; puede acceder a las rutas administrativas según sus permisos.
- **MFA pendiente:** el administrador tiene sesión, pero no completó el segundo factor; las rutas privilegiadas responden 403 con `mfa_required`.
- **Sin permiso:** el usuario tiene sesión válida, pero no posee el permiso requerido; la API responde 403.
- **Sin sesión:** una ruta administrativa responde 401 con el formato uniforme.
- **Cargando:** la API procesa la solicitud; las operaciones largas se encolan y responden con el recurso en estado inicial.
- **Éxito:** la API responde con el recurso, el resultado de la operación o la confirmación de encolado.
- **Sin Datos (Empty):** los listados públicos y administrativos responden 200 con una colección vacía y paginación en cero.
- **Publicado:** el contenido no tiene `deleted_at` y su fecha de publicación ya ocurrió; aparece en listados y búsqueda.
- **Programado:** el contenido tiene una fecha de publicación futura; no aparece en el portal ni en búsqueda, pero sí en el panel administrativo y en la vista previa.
- **Eliminado lógicamente:** el contenido conserva sus filas, tiene `deleted_at` y no aparece en listados, búsqueda ni descargas públicas.
- **Restaurado:** el contenido vuelve a estar disponible si su URL canónica sigue reservada.
- **Archivo rechazado:** el archivo no cumple tipo, tamaño, extensión, firma binaria o metadatos; la API responde con un error accionable.
- **PQRSD radicada:** la solicitud tiene radicado, código de consulta, estado `radicada` y plazo calculado.
- **PQRSD vencida:** el plazo efectivo terminó sin respuesta ni cierre; el sistema la marca `vencida` y alerta al administrador.
- **Trabajo encolado:** el correo, la revalidación o el vencimiento se programaron; la operación principal no espera al trabajo.
- **Trabajo fallido:** el trabajo agotó sus reintentos; se registra el fallo y se alerta al administrador.
- **Búsqueda sin resultados:** la API responde 200 con total cero y facetas vacías.
- **Error de validación:** la API responde 422 con detalles por campo.
- **Error de conflicto:** la API responde 409 cuando una clave natural o una transición no es válida.
- **Error de límite:** la API responde 429 con `Retry-After`.
- **Degradado:** PostgreSQL o el proveedor de correo no responden; la API mantiene liveness y degrada las operaciones dependientes.

## 4. Requerimientos de Datos y Validaciones

Estructuras conceptuales; tipos, columnas, archivos y algoritmos exactos se definen en el plan técnico.

### 4.1 Convenciones globales

- **Rutas públicas:** lectura anónima de contenido publicado, búsqueda, PQRSD público y descargas públicas.
- **Rutas administrativas:** exigen sesión, MFA y permiso; se separan de las públicas para evitar filtraciones.
- **Formato de error:** `{ error: { code, message, details, requestId } }` en `/api/v1`; Better Auth conserva su formato en `/api/auth/*`.
- **Paginación:** página, tamaño, total y total de páginas; tamaño por defecto 20 y máximo 100.
- **Fechas:** ISO 8601 en UTC; presentación en zona horaria de Colombia.
- **Borrado lógico:** contenido y auxiliares usan `deleted_at`; autenticación, auditoría y PQRSD no se eliminan.
- **Contenido enriquecido:** HTML saneado y texto plano derivado; nunca se almacena HTML sin sanear.
- **Slugs y URLs:** únicos por tipo y globales; el cambio de slug genera redirección 301.
- **Permisos:** claves `recurso:acción`; `system:all` satisface cualquier permiso.
- **Auditoría:** actor, acción, entidad, identificador, IP, agente, requestId y cambios mínimos; sin secretos ni datos personales sensibles.
- **Archivos:** tipo, extensión, tamaño y firma binaria validados; nombre seguro; checksum; miniaturas para imágenes.
- **Búsqueda:** solo contenido público, publicado y no eliminado; resultados con tipo y conteos por grupo.
- **PQRSD:** radicado único, código de consulta, tipología, estado, plazo legal, historial y datos de contacto opcionales.
- **Correo:** transaccional, con plantilla en texto y HTML, registro de envío y reintentos.
- **OpenAPI:** generado desde los contratos; toda ruta pública y administrativa documentada.

### 4.2 Usuarios, roles, permisos y auditoría

- **Usuario:** nombre y correo obligatorios; correo válido, único y normalizado a minúsculas; contraseña temporal de 12 a 128 caracteres; estado activo.
- **Cambio de contraseña:** obligatorio en el primer acceso de una cuenta creada por el administrador.
- **Desactivación:** impide iniciar sesión y revoca sesiones; no borra el usuario ni su historial.
- **Rol:** slug único, nombre obligatorio, descripción opcional y marca de sistema.
- **Permiso:** clave única `recurso:acción`, recurso y acción obligatorios.
- **Asignación:** un usuario puede tener uno o más roles; un rol puede tener uno o más permisos.
- **Protecciones:** el rol `admin` y el permiso `system:all` no se eliminan; no se puede quitar el último administrador; un usuario no puede desactivarse ni quitarse su propio rol si es el último administrador.
- **Auditoría:** el visor es de solo lectura, con filtros por actor, acción, entidad, fecha y requestId.

### 4.3 Archivos, medios y documentos

- **Imágenes:** JPEG, PNG y WebP; máximo 10 MB; texto alternativo obligatorio cuando son informativas; miniaturas de 320, 768 y 1280 px.
- **Documentos:** PDF, DOCX y XLSX; máximo 20 MB; descripción, tipo documental y fecha de publicación obligatorios.
- **Firma binaria:** debe coincidir con el tipo declarado; se rechazan archivos ejecutables, SVG, HTML y comprimidos no reconocidos.
- **Metadatos:** nombre original, MIME, extensión, tamaño, checksum SHA-256, dimensiones y tipo de medio.
- **Visibilidad:** medios privados por defecto; se hacen públicos solo cuando un contenido publicado los referencia.
- **Documentos públicos:** título, descripción, fecha, sección de Transparencia y checklist de accesibilidad declarado.
- **Versiones:** número incremental, medio, checksum y notas; la versión vigente es la de mayor número.
- **Descarga:** documentos públicos por slug y versión; medios públicos por identificador; adjuntos PQRSD solo con autorización.
- **Advertencias:** enlace HTTP, tamaño superior al recomendado, fuente o autor faltantes y checksum duplicado.

### 4.4 Contenido editorial

- **Páginas:** título, slug, sección, cuerpo enriquecido, texto plano, resumen, metadatos SEO y fecha de publicación.
- **Noticias:** título, slug, cuerpo, resumen, categoría obligatoria, etiquetas opcionales, portada, autor, fuente, destacado y fecha de publicación.
- **Programación:** una fecha futura mantiene el contenido fuera del portal hasta que llegue el momento.
- **Vista previa:** solo para administradores autenticados; no se almacena en caché pública.
- **Slug:** cambio genera 301; la URL anterior no se reutiliza; el borrado lógico conserva la reserva.
- **Restauración:** solo si la URL canónica sigue asociada al contenido.
- **RSS:** noticias publicadas, ordenadas de la más reciente a la más antigua.
- **Revalidación:** publicar, actualizar, eliminar o restaurar encola la revalidación del portal.

### 4.5 Menús, configuración y auxiliares

- **Menús:** nombre, slug y ubicación; ítems con etiqueta, enlace, destino, orden, visibilidad y jerarquía.
- **Enlaces internos:** deben existir en el registro de URLs; enlaces externos solo `http` o `https`.
- **Configuración:** clave única, valor JSON, ámbito público o privado y descripción.
- **Redirecciones:** origen y destino únicos, código 301, 302 o 308, sin ciclos ni autorreferencia.
- **Eventos:** inicio obligatorio, fin opcional posterior al inicio, todo el día, lugar o URL virtual.
- **FAQ:** pregunta, respuesta enriquecida, texto plano, categoría y orden.
- **Galerías:** título, slug, descripción y elementos con medio, texto alternativo, pie y crédito.

### 4.6 Información misional

- **Transparencia:** 10 secciones fijas; no se eliminan; una sección no aplicable exige justificación.
- **Ítems de Transparencia:** asocian contenido publicado a una sección con posición.
- **Normas:** tipo, número, año, entidad, epígrafe, resumen, vigencia, fecha, enlace oficial, medio y slug.
- **Comentarios normativos:** proyecto normativo con periodo de comentarios; comentarios ciudadanos con nombre, correo, cuerpo y moderación.
- **Contratos:** tipo, número, objeto, contratista, documento, valor, modalidad, fechas, estado, enlace SECOP y slug.
- **Documentos contractuales:** medio, tipo documental y título; se asocian a un contrato.
- **Planes:** tipo, nombre, periodo, vigencia, medio y slug.
- **Presupuestos:** año, totales y rubros por código, nombre, categoría, valor asignado y ejecutado.
- **Informes:** tipo, título, periodo, fecha de publicación, medio y slug.
- **Proyectos:** nombre, slug, descripción, estado, fechas, presupuesto y medio.
- **Datasets:** nombre, slug, descripción, formatos, licencia, enlace a datos.gov.co y fecha.
- **Recursos de dataset:** nombre, formato y archivo o enlace; no ambos vacíos.

### 4.7 Búsqueda

- **Consulta:** texto de al menos 2 caracteres; filtros por tipo, sección, categoría, año y rango de fechas.
- **Paginación:** 20 resultados por defecto, máximo 100.
- **Orden:** relevancia y luego fecha descendente.
- **Facetas:** tipo, sección, categoría y año con conteos.
- **Resultados:** título, resumen, URL, tipo, fecha y fragmento resaltado.
- **Cobertura:** páginas, noticias, documentos, normas, contratos, proyectos, planes, informes y datasets.
- **Exclusión:** contenido programado, eliminado, privado o no publicado.

### 4.8 Jobs y correo

- **Cola:** trabajos persistentes con reintentos, backoff y programación.
- **Worker:** proceso separado de la API, con la misma imagen y acceso a la base de datos.
- **Correo:** Resend en producción; en desarrollo y pruebas sin clave se registra el envío sin enviarlo.
- **Plantillas:** asunto, texto y HTML accesibles; sin secretos ni datos personales innecesarios.
- **Registro:** destinatario, plantilla, estado, intentos, identificador del proveedor y error.
- **Programaciones:** vencimiento PQRSD, limpieza de sesiones, limpieza de intentos de acceso y revalidación de contenido.
- **Alertas:** fallos reiterados de correo y PQRSD vencidas se notifican al correo administrativo configurado.

### 4.9 PQRSD

- **Tipología:** petición, queja, reclamo, solicitud de información, denuncia y sugerencia.
- **Radicado:** `PQRSD-AAAA-000001`, secuencial por año.
- **Código de consulta:** aleatorio, único, de al menos 16 caracteres, sin ambigüedad.
- **Plazos:** petición general 15 días hábiles; solicitud de información 10; queja, reclamo, denuncia y sugerencia 15.
- **Días hábiles:** calendario de Colombia con festivos fijos, Emiliani y Semana Santa.
- **Prórroga:** una sola vez, antes del vencimiento, hasta la mitad del plazo inicial y sin superar 15 días hábiles.
- **Estados:** radicada, asignada, en trámite, respondida, cerrada y vencida.
- **Transiciones:** radicada → asignada → en trámite → respondida → cerrada; vencida se asigna por vencimiento y permite responder o cerrar.
- **Radicación anónima:** opcional; si no es anónima, nombre y correo son obligatorios; documento, teléfono y dirección son opcionales.
- **Adjuntos:** hasta 3 archivos PDF, JPG o PNG de 10 MB cada uno.
- **Consulta:** radicado y código; devuelve estado, historial, respuesta y adjuntos públicos sin datos personales.
- **Respuesta:** mensaje público del administrador; el cierre exige al menos una respuesta pública.
- **Notificaciones:** acuse de recibo, respuesta y alerta interna por vencimiento.
- **Privacidad:** datos personales solo en la bandeja administrativa; nunca en logs, búsqueda o auditoría.

### 4.10 Seguridad y OpenAPI

- **Seguridad:** se implementa conforme a [T3.12-seguridad-api](./T3.12-seguridad-api.spec.md); este maestro no duplica sus reglas.
- **Sanitización:** todo HTML enriquecido se sanea antes de guardar y antes de devolver.
- **Límites:** búsqueda y PQRSD tienen límites propios; login conserva los de T3.12.
- **OpenAPI:** documento público en `/api/openapi.json`, generado desde los contratos compartidos.
- **Contratos:** request y response validados con los mismos esquemas que usa el frontend.
- **Pruebas:** unidad, integración con PostgreSQL, contrato y esquema OpenAPI.

### 4.11 Reglas de validación

- Un correo no se repite entre usuarios.
- Una contraseña temporal no se registra en logs ni auditoría.
- Un rol o permiso del sistema no se elimina.
- Un usuario inactivo no inicia sesión.
- Una imagen informativa no se registra sin texto alternativo.
- Un documento no se publica sin sección de Transparencia ni checklist de accesibilidad.
- Un archivo no se acepta si su firma binaria no coincide con su tipo.
- Un slug no se reutiliza si su URL sigue reservada.
- Un contenido programado no aparece en listados públicos ni búsqueda.
- Un contenido eliminado no se descarga ni se busca.
- Una redirección no puede apuntar a sí misma ni crear un ciclo.
- Un menú no puede tener ciclos ni ítems de otro menú como padres.
- Una noticia no se publica sin al menos una categoría.
- Un evento no termina antes de iniciar.
- Un rubro de presupuesto no se repite dentro del mismo presupuesto.
- Una PQRSD anónima no almacena datos personales.
- Una PQRSD cerrada registra fecha de cierre y al menos una respuesta pública.
- Una prórroga no se aplica dos veces ni después del vencimiento.
- Una consulta PQRSD con radicado o código incorrecto responde 404 sin revelar cuál falló.
- Un adjunto PQRSD no se sirve sin autorización.
- Un enlace interno de menú o redirección debe existir en el registro de URLs.
- Una respuesta de error no expone trazas internas en producción.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### 5.1 Reglas Ubicuas (Siempre activas)

- **RF-F3-01:** LA API DEBE versionar sus endpoints de negocio en `/api/v1`.
- **RF-F3-02:** LA API DEBE mantener `/api/health`, `/api/health/ready` y `/api/auth/*` fuera del versionado.
- **RF-F3-03:** LA API DEBE usar el formato uniforme de error en `/api/v1`.
- **RF-F3-04:** LA API DEBE conservar el formato de error de Better Auth en `/api/auth/*`.
- **RF-F3-05:** TODA RESPUESTA DE `/api/v1` DEBE incluir el requestId.
- **RF-F3-06:** TODA RUTA ADMINISTRATIVA DEBE exigir sesión válida, MFA completo y permiso.
- **RF-F3-07:** TODA RUTA PÚBLICA DEBE permitir acceso anónimo.
- **RF-F3-08:** TODO LISTADO DEBE usar paginación uniforme con tamaño máximo de 100.
- **RF-F3-09:** TODA FECHA DEBE almacenarse en UTC y presentarse en ISO 8601.
- **RF-F3-10:** TODA MUTACIÓN ADMINISTRATIVA DEBE registrarse en auditoría.
- **RF-F3-11:** TODO HTML ENRIQUECIDO DEBE sanearse antes de almacenarse y antes de devolverse.
- **RF-F3-12:** TODO CONTENIDO CON BORRADO LÓGICO DEBE conservar sus filas.
- **RF-F3-13:** NINGÚN CONTENIDO ELIMINADO DEBE aparecer en respuestas públicas.
- **RF-F3-14:** NINGÚN CONTENIDO PROGRAMADO DEBE aparecer en respuestas públicas antes de su fecha.
- **RF-F3-15:** TODO PERMISO DEBE usar el formato `recurso:acción`.
- **RF-F3-16:** EL PERMISO `system:all` DEBE satisfacer cualquier permiso requerido.
- **RF-F3-17:** LOS LOGS NO DEBEN contener contraseñas, tokens, secretos ni datos personales sensibles.
- **RF-F3-18:** LA API NO DEBE exponer rutas internas de almacenamiento.
- **RF-F3-19:** LA API NO DEBE aplicar migraciones ni seed al arrancar.
- **RF-F3-20:** LA API NO DEBE crear commit ni push sin autorización explícita.

### 5.2 T3.2 — Usuarios, roles, permisos y auditoría

<a id="t32"></a>

#### Disparados por Eventos

- **RF-F3-21:** CUANDO el administrador crea un usuario, LA API DEBE normalizar el correo y exigir una contraseña temporal válida.
- **RF-F3-22:** CUANDO el administrador crea un usuario, LA API DEBE marcarlo para cambio obligatorio de contraseña.
- **RF-F3-23:** CUANDO el administrador actualiza un usuario, LA API DEBE permitir cambiar nombre y roles sin exponer la contraseña.
- **RF-F3-24:** CUANDO el administrador desactiva un usuario, LA API DEBE revocar sus sesiones e impedir nuevos inicios.
- **RF-F3-25:** CUANDO el administrador reactiva un usuario, LA API DEBE permitir nuevamente el inicio de sesión.
- **RF-F3-26:** CUANDO el administrador crea un rol, LA API DEBE validar su slug único y su nombre.
- **RF-F3-27:** CUANDO el administrador asigna permisos a un rol, LA API DEBE registrar la relación y auditar el cambio.
- **RF-F3-28:** CUANDO el administrador crea un permiso, LA API DEBE validar la clave `recurso:acción`.
- **RF-F3-29:** CUANDO el administrador asigna roles a un usuario, LA API DEBE impedir quitar el último administrador.
- **RF-F3-30:** CUANDO el administrador solicita el restablecimiento de contraseña, LA API DEBE encolar el correo y no devolver la contraseña.
- **RF-F3-31:** CUANDO se consulta la auditoría, LA API DEBE devolver los eventos paginados y filtrables.

#### Basados en Estado

- **RF-F3-32:** MIENTRAS un usuario esté inactivo, LA API NO DEBE aceptar su sesión.
- **RF-F3-33:** MIENTRAS un usuario tenga cambio de contraseña pendiente, LA API DEBE impedir las rutas administrativas salvo el cambio de contraseña.
- **RF-F3-34:** MIENTRAS un rol sea del sistema, LA API NO DEBE permitir su eliminación.
- **RF-F3-35:** MIENTRAS un permiso sea `system:all`, LA API NO DEBE permitir su eliminación.

#### Respuestas a Errores y Excepciones

- **RF-F3-36:** SI el correo del usuario ya existe, ENTONCES LA API DEBE responder 409.
- **RF-F3-37:** SI la contraseña temporal no cumple la longitud, ENTONCES LA API DEBE responder 422.
- **RF-F3-38:** SI se intenta eliminar el rol `admin`, ENTONCES LA API DEBE responder 409.
- **RF-F3-39:** SI se intenta eliminar el permiso `system:all`, ENTONCES LA API DEBE responder 409.
- **RF-F3-40:** SI se intenta quitar el último administrador, ENTONCES LA API DEBE responder 409.
- **RF-F3-41:** SI un rol tiene usuarios asignados, ENTONCES LA API DEBE impedir su eliminación.
- **RF-F3-42:** SI la escritura de auditoría falla, ENTONCES LA API DEBE registrar el fallo sin revertir la operación principal.

#### Funciones Opcionales / Condicionales

- **RF-F3-43:** DONDE se cree un rol adicional, LA API DEBE permitir asignarle permisos existentes.
- **RF-F3-44:** DONDE se cree un permiso adicional, `system:all` DEBE seguir cubriéndolo.

### 5.3 T3.3 — Archivos, medios y documentos

<a id="t33"></a>

#### Disparados por Eventos

- **RF-F3-45:** CUANDO se carga una imagen, LA API DEBE validar MIME, extensión, firma binaria y tamaño.
- **RF-F3-46:** CUANDO se carga una imagen, LA API DEBE generar miniaturas de 320, 768 y 1280 px.
- **RF-F3-47:** CUANDO se carga una imagen informativa, LA API DEBE exigir texto alternativo.
- **RF-F3-48:** CUANDO se carga un archivo, LA API DEBE calcular su checksum SHA-256.
- **RF-F3-49:** CUANDO se carga un archivo, LA API DEBE registrar nombre original, MIME, extensión, tamaño y tipo.
- **RF-F3-50:** CUANDO se crea un documento, LA API DEBE exigir título, descripción, tipo documental y fecha.
- **RF-F3-51:** CUANDO se crea un documento público, LA API DEBE exigir al menos una sección de Transparencia.
- **RF-F3-52:** CUANDO se crea un documento público, LA API DEBE exigir el checklist de PDF accesible.
- **RF-F3-53:** CUANDO se agrega una versión de documento, LA API DEBE incrementar el número y conservar la anterior.
- **RF-F3-54:** CUANDO se publica un documento, LA API DEBE hacer público su medio asociado.
- **RF-F3-55:** CUANDO se elimina lógicamente un documento, LA API DEBE dejar de servirlo públicamente.
- **RF-F3-56:** CUANDO se restaura un documento, LA API DEBE volver a servirlo si su URL sigue reservada.

#### Basados en Estado

- **RF-F3-57:** MIENTRAS un medio sea privado, LA API NO DEBE servirlo sin autorización.
- **RF-F3-58:** MIENTRAS un documento tenga versiones, LA VERSIÓN VIGENTE DEBE ser la de mayor número.
- **RF-F3-59:** MIENTRAS un documento esté eliminado, LA API NO DEBE permitir su descarga pública.
- **RF-F3-60:** MIENTRAS una imagen esté referenciada por contenido publicado, SU MEDIO DEBE ser público.

#### Respuestas a Errores y Excepciones

- **RF-F3-61:** SI el tamaño de la imagen supera 10 MB, ENTONCES LA API DEBE rechazarla.
- **RF-F3-62:** SI el tamaño del documento supera 20 MB, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-63:** SI la firma binaria no coincide con el tipo, ENTONCES LA API DEBE rechazar el archivo.
- **RF-F3-64:** SI la extensión no está permitida, ENTONCES LA API DEBE rechazar el archivo.
- **RF-F3-65:** SI falta el texto alternativo de una imagen informativa, ENTONCES LA API DEBE rechazarla.
- **RF-F3-66:** SI falta la sección de Transparencia, ENTONCES LA API DEBE rechazar la publicación del documento.
- **RF-F3-67:** SI falta el checklist de accesibilidad, ENTONCES LA API DEBE rechazar la publicación del documento.
- **RF-F3-68:** SI el checksum ya existe, ENTONCES LA API DEBE devolver una advertencia de duplicado sin impedir la operación.
- **RF-F3-69:** SI el enlace del documento usa HTTP, ENTONCES LA API DEBE devolver una advertencia.
- **RF-F3-70:** SI falta la fuente o el autor, ENTONCES LA API DEBE devolver una advertencia.

#### Funciones Opcionales / Condicionales

- **RF-F3-71:** DONDE se cargue un DOCX o XLSX, LA API DEBE validar su firma de archivo Office.
- **RF-F3-72:** DONDE se solicite una versión anterior, LA API DEBE permitir su descarga con autorización.

### 5.4 T3.4 — Páginas y noticias

<a id="t34"></a>

#### Disparados por Eventos

- **RF-F3-73:** CUANDO el administrador crea una página, LA API DEBE registrar su URL canónica y sanear el cuerpo.
- **RF-F3-74:** CUANDO el administrador crea una noticia, LA API DEBE exigir al menos una categoría.
- **RF-F3-75:** CUANDO el administrador publica contenido con fecha futura, LA API DEBE programarlo.
- **RF-F3-76:** CUANDO el administrador solicita la vista previa, LA API DEBE devolver el contenido sin caché pública.
- **RF-F3-77:** CUANDO cambia el slug, LA API DEBE crear una redirección 301 y conservar la URL anterior.
- **RF-F3-78:** CUANDO se elimina lógicamente contenido, LA API DEBE conservar su URL reservada.
- **RF-F3-79:** CUANDO se restaura contenido, LA API DEBE validar que su URL siga reservada.
- **RF-F3-80:** CUANDO se publica o actualiza contenido, LA API DEBE encolar la revalidación del portal.
- **RF-F3-81:** CUANDO se solicita el RSS, LA API DEBE devolver las noticias publicadas más recientes.

#### Basados en Estado

- **RF-F3-82:** MIENTRAS una página o noticia esté programada, LA API NO DEBE incluirla en listados públicos ni búsqueda.
- **RF-F3-83:** MIENTRAS una página o noticia esté eliminada, LA API NO DEBE incluirla en listados públicos ni búsqueda.
- **RF-F3-84:** MIENTRAS una noticia no tenga categoría, LA API NO DEBE publicarla.
- **RF-F3-85:** MIENTRAS una noticia esté destacada, LA API DEBE permitir filtrarla como destacada.

#### Respuestas a Errores y Excepciones

- **RF-F3-86:** SI el slug ya está reservado, ENTONCES LA API DEBE responder 409.
- **RF-F3-87:** SI la fecha de publicación es inválida, ENTONCES LA API DEBE responder 422.
- **RF-F3-88:** SI se intenta restaurar contenido cuya URL fue reasignada, ENTONCES LA API DEBE responder 409.
- **RF-F3-89:** SI la noticia no tiene categoría, ENTONCES LA API DEBE responder 422.
- **RF-F3-90:** SI la página no tiene sección, ENTONCES LA API DEBE responder 422.

#### Funciones Opcionales / Condicionales

- **RF-F3-91:** DONDE se configure revalidación, LA API DEBE llamar al portal y reintentar sin bloquear la publicación.
- **RF-F3-92:** DONDE se soliciten etiquetas, LA API DEBE filtrar noticias por etiqueta.

### 5.5 T3.5 — Menús, configuración, redirecciones, eventos, FAQ y galerías

<a id="t35"></a>

#### Disparados por Eventos

- **RF-F3-93:** CUANDO se crea un menú, LA API DEBE validar su ubicación y su slug único.
- **RF-F3-94:** CUANDO se crea un ítem de menú, LA API DEBE validar que su padre pertenezca al mismo menú.
- **RF-F3-95:** CUANDO se ordenan ítems, LA API DEBE persistir la nueva posición.
- **RF-F3-96:** CUANDO se guarda una configuración, LA API DEBE validar la clave y el tipo del valor.
- **RF-F3-97:** CUANDO se consulta la configuración pública, LA API DEBE devolver solo el ámbito público.
- **RF-F3-98:** CUANDO se crea una redirección, LA API DEBE validar que no genere ciclos.
- **RF-F3-99:** CUANDO se crea un evento, LA API DEBE validar que el fin no sea anterior al inicio.
- **RF-F3-100:** CUANDO se crea una FAQ, LA API DEBE asignarle categoría y posición.
- **RF-F3-101:** CUANDO se crea una galería, LA API DEBE exigir texto alternativo en sus imágenes informativas.

#### Basados en Estado

- **RF-F3-102:** MIENTRAS un menú tenga ítems hijos, LA API NO DEBE permitir eliminar el padre sin resolverlos.
- **RF-F3-103:** MIENTRAS una configuración sea privada, LA API NO DEBE exponerla en el ámbito público.
- **RF-F3-104:** MIENTRAS una redirección esté activa, LA API DEBE resolver el origen hacia el destino.
- **RF-F3-105:** MIENTRAS un evento haya finalizado, LA API DEBE permitir listarlo como pasado.

#### Respuestas a Errores y Excepciones

- **RF-F3-106:** SI un enlace interno no existe en el registro de URLs, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-107:** SI un enlace externo no usa HTTP o HTTPS, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-108:** SI una redirección apunta a sí misma, ENTONCES LA API DEBE rechazarla.
- **RF-F3-109:** SI una redirección crea un ciclo, ENTONCES LA API DEBE rechazarla.
- **RF-F3-110:** SI un evento termina antes de iniciar, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-111:** SI un ítem de menú genera un ciclo, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-112:** SI se intenta eliminar una sección de configuración esencial, ENTONCES LA API DEBE rechazarlo.

#### Funciones Opcionales / Condicionales

- **RF-F3-113:** DONDE se use un enlace HTTP, LA API DEBE devolver una advertencia de seguridad.
- **RF-F3-114:** DONDE se use un destino externo `_blank`, LA API DEBE devolver la indicación para aplicar `rel="noopener"`.

### 5.6 T3.6 — Transparencia, normatividad y contratación

<a id="t36"></a>

#### Disparados por Eventos

- **RF-F3-115:** CUANDO se consulta la landing de Transparencia, LA API DEBE devolver las 10 secciones con sus conteos y últimos contenidos.
- **RF-F3-116:** CUANDO se marca una sección como no aplicable, LA API DEBE exigir justificación.
- **RF-F3-117:** CUANDO se asocia contenido a una sección, LA API DEBE validar que el contenido exista y no esté eliminado.
- **RF-F3-118:** CUANDO se crea una norma, LA API DEBE validar tipo, número, año y unicidad.
- **RF-F3-119:** CUANDO se publica un proyecto normativo, LA API DEBE registrar su periodo de comentarios.
- **RF-F3-120:** CUANDO un ciudadano envía un comentario normativo, LA API DEBE registrarlo en estado pendiente.
- **RF-F3-121:** CUANDO el administrador modera un comentario, LA API DEBE registrar el resultado y el moderador.
- **RF-F3-122:** CUANDO se crea un contrato, LA API DEBE validar número único, valor no negativo y enlace SECOP.
- **RF-F3-123:** CUANDO se asocia un documento contractual, LA API DEBE vincularlo al contrato.
- **RF-F3-124:** CUANDO se publica una norma o contrato, LA API DEBE registrarlo en búsqueda.

#### Basados en Estado

- **RF-F3-125:** MIENTRAS una sección sea no aplicable, LA API DEBE mostrar su justificación.
- **RF-F3-126:** MIENTRAS el periodo de comentarios esté abierto, LA API DEBE aceptar comentarios.
- **RF-F3-127:** MIENTRAS un comentario esté pendiente, LA API NO DEBE mostrarlo públicamente.
- **RF-F3-128:** MIENTRAS un comentario esté aprobado, LA API DEBE mostrarlo en el proyecto normativo.
- **RF-F3-129:** MIENTRAS una norma esté derogada, LA API DEBE mostrarla con su estado de vigencia.

#### Respuestas a Errores y Excepciones

- **RF-F3-130:** SI el periodo de comentarios está cerrado, ENTONCES LA API DEBE rechazar comentarios nuevos.
- **RF-F3-131:** SI el correo del comentarista es inválido, ENTONCES LA API DEBE responder 422.
- **RF-F3-132:** SI la norma ya existe por tipo, número y año, ENTONCES LA API DEBE responder 409.
- **RF-F3-133:** SI el contrato ya existe por número, ENTONCES LA API DEBE responder 409.
- **RF-F3-134:** SI el enlace SECOP no es HTTP o HTTPS, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-135:** SI se intenta eliminar una sección de Transparencia, ENTONCES LA API DEBE rechazarlo.

#### Funciones Opcionales / Condicionales

- **RF-F3-136:** DONDE se asocie contenido a una sección, LA API DEBE permitir ordenarlo.
- **RF-F3-137:** DONDE se consulte una norma, LA API DEBE permitir filtrar por tipo, año y vigencia.
- **RF-F3-138:** DONDE se consulte un contrato, LA API DEBE permitir filtrar por tipo, estado y fecha.

### 5.7 T3.7 — Planeación, presupuesto, informes, proyectos y datos abiertos

<a id="t37"></a>

#### Disparados por Eventos

- **RF-F3-139:** CUANDO se crea un plan, LA API DEBE validar tipo, periodo y slug único.
- **RF-F3-140:** CUANDO se crea un presupuesto, LA API DEBE validar el año único.
- **RF-F3-141:** CUANDO se registran rubros, LA API DEBE validar que el código no se repita en el presupuesto.
- **RF-F3-142:** CUANDO se calculan totales, LA API DEBE verificar que coincidan con la suma de rubros.
- **RF-F3-143:** CUANDO se crea un informe, LA API DEBE validar tipo, título y fecha.
- **RF-F3-144:** CUANDO se crea un proyecto, LA API DEBE validar fechas y estado.
- **RF-F3-145:** CUANDO se crea un dataset, LA API DEBE validar formatos, licencia y enlace a datos.gov.co.
- **RF-F3-146:** CUANDO se crea un recurso de dataset, LA API DEBE exigir archivo o enlace.
- **RF-F3-147:** CUANDO se publica información misional, LA API DEBE registrarla en búsqueda.

#### Basados en Estado

- **RF-F3-148:** MIENTRAS un presupuesto tenga rubros, LA API DEBE devolver sus totales calculados.
- **RF-F3-149:** MIENTRAS un proyecto esté en ejecución, LA API DEBE permitir filtrarlo por estado.
- **RF-F3-150:** MIENTRAS un dataset tenga recursos, LA API DEBE devolverlos ordenados.

#### Respuestas a Errores y Excepciones

- **RF-F3-151:** SI el año del presupuesto ya existe, ENTONCES LA API DEBE responder 409.
- **RF-F3-152:** SI los totales no coinciden con los rubros, ENTONCES LA API DEBE responder 422.
- **RF-F3-153:** SI un recurso de dataset no tiene archivo ni enlace, ENTONCES LA API DEBE responder 422.
- **RF-F3-154:** SI el enlace a datos.gov.co no es HTTP o HTTPS, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-155:** SI un proyecto termina antes de iniciar, ENTONCES LA API DEBE rechazarlo.

#### Funciones Opcionales / Condicionales

- **RF-F3-156:** DONDE se consulte información misional, LA API DEBE permitir filtrar por año, tipo y periodo.
- **RF-F3-157:** DONDE se consulte un dataset, LA API DEBE devolver sus recursos y formatos.

### 5.8 T3.8 — Búsqueda

<a id="t38"></a>

#### Disparados por Eventos

- **RF-F3-158:** CUANDO se consulta la búsqueda con texto, LA API DEBE devolver resultados relevantes paginados.
- **RF-F3-159:** CUANDO se aplican filtros, LA API DEBE respetar tipo, sección, categoría, año y rango de fechas.
- **RF-F3-160:** CUANDO se solicita la búsqueda, LA API DEBE devolver facetas con conteos.
- **RF-F3-161:** CUANDO no hay coincidencias exactas, LA API DEBE intentar coincidencias aproximadas.
- **RF-F3-162:** CUANDO se devuelven resultados, LA API DEBE incluir el tipo y el fragmento resaltado.

#### Basados en Estado

- **RF-F3-163:** MIENTRAS el contenido esté programado, LA API NO DEBE incluirlo en búsqueda.
- **RF-F3-164:** MIENTRAS el contenido esté eliminado, LA API NO DEBE incluirlo en búsqueda.
- **RF-F3-165:** MIENTRAS el contenido sea privado, LA API NO DEBE incluirlo en búsqueda.
- **RF-F3-166:** MIENTRAS la consulta no tenga resultados, LA API DEBE responder 200 con total cero.

#### Respuestas a Errores y Excepciones

- **RF-F3-167:** SI el texto tiene menos de 2 caracteres y no hay filtros, ENTONCES LA API DEBE responder 422.
- **RF-F3-168:** SI el tamaño de página supera 100, ENTONCES LA API DEBE responder 422.
- **RF-F3-169:** SI el rango de fechas es inválido, ENTONCES LA API DEBE responder 422.
- **RF-F3-170:** SI se supera el límite de búsquedas, ENTONCES LA API DEBE responder 429.

#### Funciones Opcionales / Condicionales

- **RF-F3-171:** DONDE se consulte por tipo, LA API DEBE devolver el conteo de cada grupo.
- **RF-F3-172:** DONDE se consulte una sección, LA API DEBE incluir su nombre y código.

### 5.9 T3.9 — Jobs, worker y correo

<a id="t39"></a>

#### Disparados por Eventos

- **RF-F3-173:** CUANDO se encola un correo, EL WORKER DEBE procesarlo con reintentos y backoff.
- **RF-F3-174:** CUANDO Resend confirma el envío, EL SISTEMA DEBE registrar el identificador del proveedor.
- **RF-F3-175:** CUANDO falla un correo, EL SISTEMA DEBE registrar el error y reintentar hasta el límite.
- **RF-F3-176:** CUANDO se agotan los reintentos, EL SISTEMA DEBE alertar al correo administrativo.
- **RF-F3-177:** CUANDO se ejecuta la limpieza, EL SISTEMA DEBE eliminar sesiones vencidas e intentos antiguos.
- **RF-F3-178:** CUANDO se ejecuta el control de vencimientos, EL SISTEMA DEBE marcar las PQRSD vencidas.
- **RF-F3-179:** CUANDO se publica contenido, EL SISTEMA DEBE encolar la revalidación configurada.
- **RF-F3-180:** CUANDO se solicita restablecer contraseña, EL SISTEMA DEBE enviar un enlace temporal.
- **RF-F3-181:** CUANDO se solicita verificar correo, EL SISTEMA DEBE enviar el enlace de verificación.

#### Basados en Estado

- **RF-F3-182:** MIENTRAS no exista clave de Resend en desarrollo o pruebas, EL SISTEMA DEBE registrar el correo sin enviarlo.
- **RF-F3-183:** MIENTRAS no exista URL de revalidación, EL SISTEMA DEBE omitir la llamada sin fallar.
- **RF-F3-184:** MIENTRAS el worker esté detenido, LA API DEBE seguir operando y los trabajos DEBEN permanecer encolados.
- **RF-F3-185:** MIENTRAS un trabajo esté en curso, EL SISTEMA NO DEBE duplicar su ejecución.

#### Respuestas a Errores y Excepciones

- **RF-F3-186:** SI falta `RESEND_API_KEY` en producción, ENTONCES LA API DEBE impedir el arranque.
- **RF-F3-187:** SI falta `RESEND_FROM` en producción, ENTONCES LA API DEBE impedir el arranque.
- **RF-F3-188:** SI el envío supera los reintentos, ENTONCES EL SISTEMA DEBE conservar el estado fallido.
- **RF-F3-189:** SI la revalidación falla, ENTONCES EL SISTEMA DEBE reintentar y registrar el fallo.
- **RF-F3-190:** SI la limpieza falla, ENTONCES EL SISTEMA DEBE registrar el error y continuar con las siguientes tareas programadas.

#### Funciones Opcionales / Condicionales

- **RF-F3-191:** DONDE se configure un correo administrativo, EL SISTEMA DEBE enviar allí las alertas.
- **RF-F3-192:** DONDE se agregue una plantilla nueva, EL SISTEMA DEBE incluir texto y HTML accesibles.

### 5.10 T3.10 — PQRSD público

<a id="t310"></a>

#### Disparados por Eventos

- **RF-F3-193:** CUANDO un ciudadano radica una PQRSD, LA API DEBE validar tipo, asunto, cuerpo, consentimiento y adjuntos.
- **RF-F3-194:** CUANDO la radicación es válida, LA API DEBE generar radicado y código de consulta.
- **RF-F3-195:** CUANDO se radica una PQRSD, LA API DEBE calcular el plazo legal en días hábiles.
- **RF-F3-196:** CUANDO se radica una PQRSD, LA API DEBE registrar el mensaje inicial y el historial de estado.
- **RF-F3-197:** CUANDO la PQRSD tiene correo, LA API DEBE encolar el acuse de recibo.
- **RF-F3-198:** CUANDO el ciudadano consulta con radicado y código, LA API DEBE devolver el estado y el historial público.
- **RF-F3-199:** CUANDO el ciudadano descarga un adjunto público, LA API DEBE validar radicado y código.
- **RF-F3-200:** CUANDO se radica una PQRSD anónima, LA API DEBE no almacenar datos personales.

#### Basados en Estado

- **RF-F3-201:** MIENTRAS una PQRSD esté radicada, LA API DEBE mostrar estado, fecha y plazo.
- **RF-F3-202:** MIENTRAS una PQRSD tenga respuesta, LA API DEBE mostrar la respuesta pública.
- **RF-F3-203:** MIENTRAS una PQRSD esté vencida, LA API DEBE mostrarla como vencida.
- **RF-F3-204:** MIENTRAS una PQRSD esté cerrada, LA API DEBE mostrar su fecha de cierre.

#### Respuestas a Errores y Excepciones

- **RF-F3-205:** SI el radicado o el código no coinciden, ENTONCES LA API DEBE responder 404 sin revelar cuál falló.
- **RF-F3-206:** SI faltan nombre o correo en una radicación identificada, ENTONCES LA API DEBE responder 422.
- **RF-F3-207:** SI el tipo no es válido, ENTONCES LA API DEBE responder 422.
- **RF-F3-208:** SI el asunto o el cuerpo no cumplen longitud, ENTONCES LA API DEBE responder 422.
- **RF-F3-209:** SI una radicación anónima incluye datos personales, ENTONCES LA API DEBE rechazarla.
- **RF-F3-210:** SI un adjunto excede 10 MB o el tipo no está permitido, ENTONCES LA API DEBE rechazarlo.
- **RF-F3-211:** SI se supera el límite de radicaciones, ENTONCES LA API DEBE responder 429.
- **RF-F3-212:** SI falta el consentimiento de tratamiento de datos, ENTONCES LA API DEBE responder 422.

#### Funciones Opcionales / Condicionales

- **RF-F3-213:** DONDE la radicación sea anónima, LA API DEBE devolver solo radicado, código y plazo.
- **RF-F3-214:** DONDE la radicación tenga correo, LA API DEBE notificar el acuse.
- **RF-F3-215:** DONDE se consulte la PQRSD, LA API DEBE omitir datos personales y notas internas.

### 5.11 T3.11 — PQRSD administrativo

<a id="t311"></a>

#### Disparados por Eventos

- **RF-F3-216:** CUANDO el administrador consulta la bandeja, LA API DEBE filtrar por estado, tipo, responsable, plazo y texto.
- **RF-F3-217:** CUANDO el administrador asigna una PQRSD, LA API DEBE registrar responsable, fecha y cambio de estado.
- **RF-F3-218:** CUANDO el administrador responde, LA API DEBE registrar un mensaje público y cambiar a respondida.
- **RF-F3-219:** CUANDO el administrador agrega una nota interna, LA API DEBE guardarla sin mostrarla al ciudadano.
- **RF-F3-220:** CUANDO el administrador cierra una PQRSD, LA API DEBE exigir al menos una respuesta pública.
- **RF-F3-221:** CUANDO el administrador prorroga, LA API DEBE validar que sea única, previa al vencimiento y dentro del máximo.
- **RF-F3-222:** CUANDO el administrador solicita reportes, LA API DEBE devolver totales por tipo, estado y periodo.
- **RF-F3-223:** CUANDO el administrador exporta CSV, LA API DEBE generar un archivo UTF-8 con encabezados.
- **RF-F3-224:** CUANDO se responde una PQRSD con correo, LA API DEBE encolar la notificación al ciudadano.
- **RF-F3-225:** CUANDO se descarga un adjunto administrativo, LA API DEBE exigir permiso.

#### Basados en Estado

- **RF-F3-226:** MIENTRAS una PQRSD esté radicada, LA API DEBE permitir asignarla o iniciar trámite.
- **RF-F3-227:** MIENTRAS una PQRSD esté asignada, LA API DEBE permitir iniciar trámite, responder o marcar vencida.
- **RF-F3-228:** MIENTRAS una PQRSD esté en trámite, LA API DEBE permitir responder o marcar vencida.
- **RF-F3-229:** MIENTRAS una PQRSD esté vencida, LA API DEBE permitir responder o cerrar.
- **RF-F3-230:** MIENTRAS una PQRSD esté respondida, LA API DEBE permitir cerrarla.
- **RF-F3-231:** MIENTRAS una PQRSD esté cerrada, LA API NO DEBE permitir nuevas transiciones.

#### Respuestas a Errores y Excepciones

- **RF-F3-232:** SI la transición no está permitida, ENTONCES LA API DEBE responder 409.
- **RF-F3-233:** SI se intenta cerrar sin respuesta pública, ENTONCES LA API DEBE responder 409.
- **RF-F3-234:** SI se intenta prorrogar dos veces, ENTONCES LA API DEBE responder 409.
- **RF-F3-235:** SI se intenta prorrogar después del vencimiento, ENTONCES LA API DEBE responder 409.
- **RF-F3-236:** SI la prórroga supera la mitad del plazo o 15 días hábiles, ENTONCES LA API DEBE responder 422.
- **RF-F3-237:** SI el responsable no está activo, ENTONCES LA API DEBE rechazar la asignación.
- **RF-F3-238:** SI el rango de reporte es inválido, ENTONCES LA API DEBE responder 422.
- **RF-F3-239:** SI el CSV supera el límite de filas, ENTONCES LA API DEBE responder 422 con instrucción de acotar el rango.
- **RF-F3-240:** SI el usuario no tiene permiso de exportación, ENTONCES LA API DEBE responder 403.

#### Funciones Opcionales / Condicionales

- **RF-F3-241:** DONDE se consulte el detalle, LA API DEBE incluir historial, asignaciones, mensajes y adjuntos.
- **RF-F3-242:** DONDE se exporte, LA API DEBE omitir cuerpo, notas internas y tokens.
- **RF-F3-243:** DONDE se genere un reporte trimestral, LA API DEBE conservar el snapshot.

### 5.12 T3.12 — Integración de seguridad

<a id="t312"></a>

- **RF-F3-244:** LA API DEBE implementar T3.12 conforme a [T3.12-seguridad-api](./T3.12-seguridad-api.spec.md).
- **RF-F3-245:** TODO MÓDULO CON HTML ENRIQUECIDO DEBE usar el saneador antes de guardar y devolver.
- **RF-F3-246:** LA BÚSQUEDA DEBE tener un límite propio por IP.
- **RF-F3-247:** LA RADICACIÓN Y LA CONSULTA PQRSD DEBEN tener límites propios por IP.
- **RF-F3-248:** TODA MUTACIÓN DE `/api/v1` DEBE quedar cubierta por origen y CSRF.
- **RF-F3-249:** LAS RESPUESTAS DE AUTENTICACIÓN Y CSRF NO DEBEN almacenarse en caché.
- **RF-F3-250:** LOS ERRORES DE PRODUCCIÓN NO DEBEN exponer trazas internas.

### 5.13 T3.13 — OpenAPI, contratos y pruebas

<a id="t313"></a>

- **RF-F3-251:** LA API DEBE publicar `/api/openapi.json` generado desde los contratos.
- **RF-F3-252:** TODA RUTA PÚBLICA Y ADMINISTRATIVA DEBE aparecer en OpenAPI.
- **RF-F3-253:** TODO REQUEST Y RESPONSE DE `/api/v1` DEBE validarse con los esquemas compartidos.
- **RF-F3-254:** LAS PRUEBAS DE CONTRATO DEBEN detectar cambios incompatibles.
- **RF-F3-255:** LAS PRUEBAS DE INTEGRACIÓN DEBEN cubrir los flujos críticos contra `cpgmae_test`.
- **RF-F3-256:** OPENAPI NO DEBE incluir secretos ni datos de ejemplo personales.
- **RF-F3-257:** EL DOCUMENTO OPENAPI DEBE conservar el formato uniforme de error.
- **RF-F3-258:** TODA RUTA NUEVA DEBE registrarse en el documento OpenAPI en la misma tarea.
- **RF-F3-259:** LAS PRUEBAS DE ESQUEMA DEBEN validar que OpenAPI y los contratos coincidan.
- **RF-F3-260:** LA API NO DEBE publicar endpoints sin contrato compartido.

## 6. Criterios de Aceptación

- [ ] Las rutas públicas de contenido, búsqueda y PQRSD funcionan sin sesión.
- [ ] Las rutas administrativas responden 401 sin sesión y 403 sin permiso o sin MFA.
- [ ] El CRUD de usuarios, roles y permisos funciona con las protecciones del sistema.
- [ ] El usuario creado por el administrador cambia su contraseña en el primer acceso.
- [ ] El visor de auditoría lista eventos paginados y no permite modificarlos.
- [ ] La carga de imágenes valida tipo, tamaño, firma y texto alternativo.
- [ ] La carga de documentos valida tipo, tamaño, firma, sección y checklist.
- [ ] Las miniaturas de 320, 768 y 1280 px se generan y sirven.
- [ ] Las versiones de documento conservan la anterior y descargan la vigente por defecto.
- [ ] Una página o noticia programada no aparece en el portal ni en búsqueda.
- [ ] La vista previa administrativa funciona para contenido no publicado.
- [ ] El cambio de slug genera una redirección 301 y conserva la URL anterior.
- [ ] El borrado lógico y la restauración respetan la reserva de URL.
- [ ] Los menús validan jerarquía, ciclos y enlaces internos.
- [ ] La configuración pública no expone claves privadas.
- [ ] Las redirecciones rechazan ciclos y autorreferencias.
- [ ] La landing de Transparencia devuelve las 10 secciones con conteos.
- [ ] Las normas y contratos validan unicidad y enlaces.
- [ ] Los comentarios normativos se moderan y solo los aprobados son públicos.
- [ ] Los presupuestos validan totales contra rubros.
- [ ] Los datasets exigen archivo o enlace por recurso.
- [ ] La búsqueda devuelve resultados, facetas y conteos por tipo.
- [ ] La búsqueda excluye contenido programado, eliminado y privado.
- [ ] La búsqueda usa coincidencia aproximada cuando no hay exacta.
- [ ] El worker procesa correos, limpiezas, vencimientos y revalidaciones.
- [ ] En desarrollo sin clave de Resend, el correo se registra y no se envía.
- [ ] La PQRSD pública genera radicado y código y calcula el plazo legal.
- [ ] La PQRSD anónima no almacena datos personales.
- [ ] La consulta PQRSD exige radicado y código y no revela datos personales.
- [ ] La bandeja administrativa filtra, asigna, responde y cierra con reglas.
- [ ] La prórroga se aplica una sola vez y dentro del máximo legal.
- [ ] El reporte CSV se genera en UTF-8 y audita la exportación.
- [ ] Las cabeceras de seguridad, CSRF, origen y límites de T3.12 están activos.
- [ ] `/api/openapi.json` incluye todas las rutas y no contiene secretos.
- [ ] Las pruebas de contrato detectan un cambio incompatible.
- [ ] `pnpm --filter @cpgmae/api test:integration` pasa contra `cpgmae_test`.
- [ ] `pnpm validate` y `pnpm format:check` pasan.
- [ ] `TASKS.md` refleja la spec y el plan maestros de la Fase 3.
- [ ] No se creó ningún commit ni push durante la planificación.

## 7. Dudas Abiertas / Pendientes

- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma el dominio verificado y la dirección `RESEND_FROM` para producción?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma la retención de 5 años para datos personales de PQRSD y la fecha de anonimización?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma los plazos legales por tipo y el calendario de festivos usado para el cálculo?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma que la denuncia puede radicarse de forma anónima?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad aprueba el formato CSV con UTF-8, coma y encabezados en español?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma que los roles adicionales no exigirán MFA y que solo `admin` lo requiere?
- [ ] [NECESITA ACLARACIÓN] ¿La entidad confirma que los documentos de Office se limitan a DOCX y XLSX?
- [ ] [NECESITA ACLARACIÓN] ¿La consulta pública de PQRSD debe permitir descargar los adjuntos públicos o solo mostrar sus metadatos?
