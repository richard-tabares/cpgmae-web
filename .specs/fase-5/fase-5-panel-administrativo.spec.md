# Spec: Fase 5 — Panel administrativo

> Fuente funcional: `Sitio Web.md`, `TASKS.md` (T5.1 a T5.10) y `.specs/constitution.md`.
> Alcance: autenticación del panel, shell administrativo y operación completa del contenido, PQRSD, usuarios, roles, auditoría y reportes.
> Esta especificación define QUÉ y POR QUÉ. La implementación técnica vive en `fase-5-panel-administrativo.plan.md`.

## 1. Contexto y Objetivo

La Fase 4 dejó el portal público navegable y consumiendo la API completa, pero el panel administrativo solo existe como una ruta de validación de sesión. El objetivo de la Fase 5 es que una persona con rol administrativo pueda iniciar sesión con segundo factor, operar todo el contenido del portal, gestionar las PQRSD y su cumplimiento, administrar usuarios/roles y consultar la auditoría sin intervención técnica, cumpliendo WCAG 2.1 AA y la Resolución 1519 de 2020.

El panel debe ser operable por una persona no técnica: formularios claros, estados de carga/éxito/error explícitos, confirmaciones destructivas, borrado lógico con restauración, vista previa antes de publicar y mensajes en español.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia principal:** Como administrador del portal quiero operar el contenido, las PQRSD, los usuarios y los reportes desde un panel seguro para mantener la información pública actualizada y trazable sin depender del equipo técnico.
- **Historias secundarias:**
  - Como administrador quiero configurar mi segundo factor y cambiar mi contraseña para proteger el panel.
  - Como editor quiero ver únicamente las secciones para las que tengo permiso.
  - Como responsable de PQRSD quiero asignar, responder y cerrar solicitudes dentro de los plazos legales.
  - Como auditor quiero consultar el historial de cambios sin poder modificarlo.
- **Fuera de alcance:**
  - Migración de contenido legacy, remediación documental y cortes de Fase 6.
  - Aplicación móvil nativa o PWA offline.
  - Editor de texto enriquecido con formato visual avanzado (se usa HTML asistido con vista previa).
  - Borrado físico de contenido, usuarios, PQRSD o auditoría.
  - Envío de correo masivo, campañas o notificaciones push.
  - Rediseño del portal público.
  - Operación de infraestructura, respaldo o monitoreo (Fase 8).
  - Creación de roles semilla adicionales; el único rol del sistema es `admin`.

## 3. Especificación de UI / UX (Estados de la Interfaz)

### 3.1 Matriz global de estados

- **Inicial / Por defecto:** el panel muestra la navegación permitida, el título de la sección y la acción principal habilitada según permisos.
- **Cargando:** esqueletos o indicador de carga con texto “Cargando…” en regiones `role="status"`; los botones de envío se deshabilitan y anuncian el envío.
- **Éxito:** confirmación visible con `toast` y, cuando aplica, el listado se actualiza sin recargar la página completa.
- **Sin datos (Empty):** mensaje explicativo, sin tablas vacías, con acción para crear el primer registro cuando el usuario tiene permiso.
- **Error:** mensaje en español; los errores de validación se muestran junto al campo y se enfoca el primer campo inválido; los errores de red/servidor se muestran en un `Alert` de error con opción de reintentar.
- **Sin permiso:** las acciones no permitidas no se muestran o se muestran deshabilitadas; si se accede por URL directa, se muestra un estado de acceso denegado, nunca datos sensibles.

### 3.2 Autenticación

- Pantalla de ingreso con correo y contraseña, enlace de recuperación y mensajes genéricos que no revelan si un correo existe.
- Alta de segundo factor con instrucciones, código TOTP de 6 dígitos y códigos de respaldo descargables.
- Pantalla de cambio de contraseña obligatorio cuando la cuenta fue creada o restablecida por un administrador.
- Cierre de sesión visible en el encabezado del panel y cierre por inactividad según la sesión del servidor.
- Nunca se muestran contraseñas, códigos TOTP ni códigos de respaldo en registros o auditoría.

### 3.3 Shell administrativo y navegación

- Encabezado con nombre del sitio, nombre del usuario, rol y acción de salir.
- Navegación lateral agrupada: Contenido, Configuración, Normatividad y contratación, Planeación y proyectos, Usuarios y auditoría, PQRSD y Reportes.
- Solo se muestran los grupos y enlaces para los que el usuario tiene permiso de lectura.
- Migas de pan en todas las pantallas internas y enlace “Saltar al contenido principal”.
- En pantallas pequeñas la navegación se colapsa en un control accesible con `aria-expanded` y cierre con Escape.
- El dashboard muestra accesos rápidos, pendientes de PQRSD, publicaciones recientes y estado de cumplimiento.

### 3.4 Listados y formularios

- Listados con título, descripción, búsqueda, filtros, paginación, contador de resultados y acciones por fila.
- Tablas con encabezados de columna, título accesible y desplazamiento horizontal accesible en pantallas estrechas.
- Acciones destructivas con diálogo de confirmación que nombra el registro y explica la consecuencia (borrado lógico).
- Formularios con etiquetas visibles, campos obligatorios marcados, ayudas, mensajes de error y resumen de errores.
- Editor de cuerpo con área de texto HTML, ayudas de formato permitido, contador y vista previa renderizada antes de guardar.
- Vista previa de contenido publicado o programado con el mismo componente de renderizado del portal público.

### 3.5 PQRSD

- Bandeja con filtros por estado, tipo, responsable, rango de fechas y búsqueda por radicado o solicitante.
- Indicadores de vencimiento: vigente, próximo a vencer y vencida.
- Detalle con datos del solicitante, relato, adjuntos, historial de estados, asignaciones y mensajes.
- Acciones de asignar, responder públicamente, registrar nota interna, cambiar estado, prorrogar y exportar.
- Los mensajes internos se distinguen visualmente y nunca son visibles para el ciudadano.

### 3.6 Accesibilidad y contenido

- Todo control es alcanzable por teclado, tiene nombre accesible y foco visible.
- Los cambios de estado relevantes se anuncian en regiones vivas.
- Los textos alternativos son obligatorios para imágenes publicadas.
- No se usan solo colores para comunicar estado; se acompaña de texto o icono.
- El panel funciona en resoluciones desde 320 px y con zoom de hasta 200 %.

## 4. Requerimientos de Datos y Validaciones

### 4.1 Convenciones globales

- Las fechas de publicación y programación se expresan en la zona `America/Bogota` y se muestran en formato legible en español.
- Los identificadores de registros se manejan internamente; el usuario ve radicados, títulos o slugs.
- Los campos opcionales vacíos se envían como nulos cuando el contrato lo permita.
- Los formularios validan en el cliente con los contratos compartidos antes de enviar y muestran los errores del servidor cuando existan.
- Los listados se paginan; el tamaño de página por defecto es 20 y el máximo permitido por la API es 100.

### 4.2 T5.1 Autenticación, shell y dashboard

- **Correo:** obligatorio, formato de correo válido.
- **Contraseña:** obligatoria, entre 12 y 128 caracteres.
- **Código TOTP:** obligatorio, 6 dígitos numéricos.
- **Nueva contraseña:** obligatoria, entre 12 y 128 caracteres, distinta de la anterior.
- **Dashboard:** muestra conteos y últimos registros disponibles según permisos.

### 4.3 T5.2 Páginas y noticias

- **Título:** obligatorio, máximo 200 caracteres.
- **Slug:** obligatorio, único, minúsculas, números y guiones.
- **Resumen:** opcional, máximo 500 caracteres.
- **Cuerpo:** HTML permitido; no puede quedar vacío al publicar.
- **Sección / categoría / etiquetas:** según contrato; categoría y etiquetas opcionales.
- **Fecha de publicación:** pasada, presente o futura; futura equivale a programada.
- **Imagen destacada:** opcional, debe ser un medio público con texto alternativo.
- **Estado editorial visible:** Borrador (sin fecha), Programada (fecha futura) o Publicada (fecha pasada/presente).
- **Borrado:** lógico, con restauración; no se elimina físicamente salvo mediante la acción explícita “Eliminar definitivamente”, reservada a administradores y disponible solo para registros ya retirados.

### 4.4 T5.3 Documentos y medios

- **Título y slug:** obligatorios y únicos.
- **Archivo de documento:** obligatorio, PDF u otro formato permitido por la API, con tamaño máximo de 20 MB.
- **Versión:** número entero creciente; el historial es de solo lectura salvo agregar una nueva versión.
- **Texto alternativo de imagen:** obligatorio para medios públicos.
- **Crédito y pie de foto:** opcionales, máximo indicado por el contrato.
- **Visibilidad:** pública o privada; un documento publicado requiere archivo público.
- **Borrado:** lógico; el medio no puede eliminarse si está referenciado por un documento.

### 4.5 T5.4 Menús, configuración y redirecciones

- **Menú:** nombre y ubicación obligatorios (encabezado, pie, lateral u otro).
- **Ítem de menú:** etiqueta y destino obligatorios; el destino puede ser una ruta interna o URL externa válida.
- **Orden:** posición entera; se permiten subir, bajar y anidar sin crear ciclos.
- **Configuración:** claves fijas del catálogo; cada valor respeta su tipo (texto, correo, URL, booleano, número, lista).
- **Redirección:** origen y destino obligatorios; código 301, 302 o 308; no se permiten ciclos ni destinos inválidos.
- **Borrado:** lógico con restauración cuando aplique.

### 4.6 T5.5 Galerías, eventos, FAQ y participación

- **Galería:** título y slug obligatorios; ítems con medio público y texto alternativo.
- **Evento:** título, fecha de inicio y lugar obligatorios; fecha de fin no anterior al inicio.
- **FAQ:** pregunta y respuesta obligatorias; categoría opcional; orden configurable.
- **Participación:** se opera mediante páginas, eventos, preguntas frecuentes y documentos existentes; no se crean estructuras de datos nuevas.
- **Borrado:** lógico con restauración donde la API lo permita.

### 4.7 T5.6 Normatividad, contratación y convenios

- **Norma:** tipo, número, año, título y fecha obligatorios; enlace o archivo descargable.
- **Proyecto normativo / comentario:** estado pendiente, aprobado o rechazado; solo se modera lo pendiente.
- **Contrato / convenio:** número, objeto, contratista, valor y fechas obligatorios según contrato.
- **Documento contractual:** medio público asociado; se puede agregar y retirar.
- **Borrado:** lógico con restauración para normas, contratos y convenios.

### 4.8 T5.7 Planeación, presupuesto, informes, proyectos y datos abiertos

- **Plan / informe / proyecto:** título, tipo/periodo y año obligatorios según contrato; enlace o documento.
- **Presupuesto:** año obligatorio y único; ítems con concepto, valor y posición.
- **Dataset:** título, formato y año obligatorios; recursos con nombre, URL o medio y formato.
- **Valores monetarios:** se capturan como texto decimal y se validan según contrato; se muestran con separador de miles.
- **Borrado:** lógico con restauración.

### 4.9 T5.8 Usuarios, roles y auditoría

- **Usuario:** nombre, correo y al menos un rol obligatorios al crear.
- **Contraseña temporal:** generada por el sistema; no se muestra después de la respuesta inicial.
- **Roles:** slug, nombre y permisos; el rol del sistema no se puede eliminar.
- **Desactivación:** no se puede desactivar la propia cuenta ni dejar el sistema sin administrador activo.
- **Auditoría:** solo lectura; filtros por actor, acción, entidad y rango de fechas.

### 4.10 T5.9 PQRSD

- **Radicado:** identificador visible, no editable.
- **Asignación:** responsable activo con permiso de gestión de PQRSD.
- **Mensaje público:** obligatorio para marcar una solicitud como respondida.
- **Nota interna:** no cambia el estado ni se publica.
- **Prórroga:** días entre 1 y 15, motivo mínimo 10 caracteres, una sola vez por solicitud.
- **Transiciones de estado:** solo las permitidas por el flujo; no se puede responder o cerrar sin respuesta pública.
- **Adjuntos:** descarga autenticada; nunca se exponen públicamente.

### 4.11 T5.10 Reportes y Transparencia

- **Contenido publicado:** conteos por tipo y fecha.
- **PQRSD:** totales por tipo y estado, vencidas, prórrogas y promedio de días de respuesta.
- **Enlaces rotos:** lista de origen, destino y estado HTTP.
- **Transparencia:** secciones con ítems, secciones sin ítems y secciones marcadas “no aplica” con justificación.
- **Exportación:** CSV de PQRSD con límite de filas de la API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### 5.1 Reglas ubicuas del panel

- **RF-U01:** EL SISTEMA DEBE exigir una sesión válida para acceder a cualquier pantalla del panel administrativo.
- **RF-U02:** EL SISTEMA DEBE impedir el acceso al panel cuando el segundo factor esté pendiente o la contraseña deba cambiarse.
- **RF-U03:** EL SISTEMA DEBE mostrar únicamente las secciones y acciones para las que la persona tiene permiso.
- **RF-U04:** EL SISTEMA DEBE validar cada formulario con los contratos compartidos antes de enviar datos.
- **RF-U05:** EL SISTEMA DEBE anunciar los estados de carga, éxito y error en regiones accesibles.
- **RF-U06:** EL SISTEMA DEBE conservar la información eliminada lógicamente y ofrecer su restauración cuando el módulo lo permita. La eliminación física solo puede ejecutarse de forma explícita por un administrador sobre un registro previamente retirado.
- **RF-U07:** EL SISTEMA DEBE confirmar toda acción destructiva antes de ejecutarla.
- **RF-U08:** EL SISTEMA DEBE registrar en auditoría toda mutación sensible realizada desde el panel.
- **RF-U09:** EL SISTEMA DEBE funcionar con teclado, lector de pantalla y zoom de hasta 200 %.
- **RF-U10:** EL SISTEMA DEBE mostrar los mensajes de error en español sin exponer detalles internos, secretos ni trazas.

### 5.2 T5.1 — Autenticación, shell y dashboard

#### Reglas ubicuas
- **RF-T5.1-01:** EL SISTEMA DEBE ofrecer ingreso con correo y contraseña.
- **RF-T5.1-02:** EL SISTEMA DEBE ofrecer cierre de sesión desde el encabezado del panel.
- **RF-T5.1-03:** EL SISTEMA DEBE mostrar el dashboard con accesos rápidos y pendientes según permisos.

#### Disparados por eventos
- **RF-T5.1-04:** CUANDO la persona envía credenciales válidas sin segundo factor configurado, EL SISTEMA DEBE dirigirla al alta de segundo factor.
- **RF-T5.1-05:** CUANDO la persona envía credenciales válidas con segundo factor configurado, EL SISTEMA DEBE solicitar el código TOTP.
- **RF-T5.1-06:** CUANDO la persona introduce un código TOTP válido, EL SISTEMA DEBE abrir el panel.
- **RF-T5.1-07:** CUANDO la persona elige “Salir”, EL SISTEMA DEBE cerrar la sesión y regresar al ingreso.
- **RF-T5.1-08:** CUANDO la cuenta tiene cambio de contraseña obligatorio, EL SISTEMA DEBE dirigir a la pantalla de cambio antes de abrir el panel.
- **RF-T5.1-09:** CUANDO la persona cambia su contraseña correctamente, EL SISTEMA DEBE habilitar el acceso al panel sin volver a exigir el cambio.

#### Basados en estado
- **RF-T5.1-10:** MIENTRAS la sesión esté activa, EL SISTEMA DEBE mostrar el nombre y los roles de la persona en el encabezado.
- **RF-T5.1-11:** MIENTRAS el segundo factor esté pendiente, EL SISTEMA DEBE bloquear las pantallas de contenido y mostrar solo el alta de segundo factor.

#### Respuestas a errores
- **RF-T5.1-12:** SI las credenciales son inválidas, ENTONCES EL SISTEMA DEBE mostrar un mensaje genérico sin indicar qué dato falló.
- **RF-T5.1-13:** SI el código TOTP es inválido o expiró, ENTONCES EL SISTEMA DEBE mostrar el error y permitir reintentar.
- **RF-T5.1-14:** SI la sesión expira durante una operación, ENTONCES EL SISTEMA DEBE redirigir al ingreso conservando un mensaje de sesión expirada.

### 5.3 T5.2 — Páginas y noticias

#### Reglas ubicuas
- **RF-T5.2-01:** EL SISTEMA DEBE listar páginas y noticias con búsqueda, filtros y paginación.
- **RF-T5.2-02:** EL SISTEMA DEBE permitir crear y editar páginas y noticias con los campos del contrato.
- **RF-T5.2-03:** EL SISTEMA DEBE permitir editar HTML del cuerpo con vista previa renderizada.
- **RF-T5.2-04:** EL SISTEMA DEBE gestionar categorías y etiquetas de noticias.

#### Disparados por eventos
- **RF-T5.2-05:** CUANDO la persona guarda una página o noticia sin fecha de publicación, EL SISTEMA DEBE conservarla como borrador.
- **RF-T5.2-06:** CUANDO la persona programa una fecha futura, EL SISTEMA DEBE mostrarla como programada.
- **RF-T5.2-07:** CUANDO la persona publica con fecha pasada o presente, EL SISTEMA DEBE mostrarla como publicada.
- **RF-T5.2-08:** CUANDO la persona despublica, EL SISTEMA DEBE retirar la fecha de publicación vigente.
- **RF-T5.2-09:** CUANDO la persona solicita vista previa, EL SISTEMA DEBE mostrar el contenido con el render del portal.

#### Basados en estado
- **RF-T5.2-10:** MIENTRAS una categoría tenga noticias asociadas, EL SISTEMA DEBE impedir su eliminación.
- **RF-T5.2-11:** MIENTRAS un registro esté eliminado, EL SISTEMA DEBE mostrarlo en el filtro de eliminados y ofrecer restauración.

#### Respuestas a errores
- **RF-T5.2-12:** SI el slug ya existe, ENTONCES EL SISTEMA DEBE mostrar el error junto al campo sin perder los datos.
- **RF-T5.2-13:** SI se intenta publicar sin cuerpo, ENTONCES EL SISTEMA DEBE impedir la publicación y explicar el motivo.

### 5.4 T5.3 — Documentos y medios

#### Reglas ubicuas
- **RF-T5.3-01:** EL SISTEMA DEBE listar documentos y medios con filtros y paginación.
- **RF-T5.3-02:** EL SISTEMA DEBE permitir crear documentos con archivo y metadatos.
- **RF-T5.3-03:** EL SISTEMA DEBE permitir agregar y consultar versiones de un documento.
- **RF-T5.3-04:** EL SISTEMA DEBE permitir subir medios y editar sus metadatos.
- **RF-T5.3-05:** EL SISTEMA DEBE exigir texto alternativo para imágenes públicas.

#### Disparados por eventos
- **RF-T5.3-06:** CUANDO la persona sube un archivo mayor al límite, EL SISTEMA DEBE rechazarlo con un mensaje claro.
- **RF-T5.3-07:** CUANDO la persona sube un archivo duplicado, EL SISTEMA DEBE advertir la coincidencia sin bloquear necesariamente.
- **RF-T5.3-08:** CUANDO la persona agrega una versión, EL SISTEMA DEBE actualizar la versión vigente y conservar las anteriores.

#### Basados en estado
- **RF-T5.3-09:** MIENTRAS un medio esté referenciado por un documento, EL SISTEMA DEBE impedir su eliminación.
- **RF-T5.3-10:** MIENTRAS un medio esté privado, EL SISTEMA DEBE impedir su uso como imagen pública.

#### Respuestas a errores
- **RF-T5.3-11:** SI el archivo no tiene formato permitido, ENTONCES EL SISTEMA DEBE rechazarlo antes de enviarlo.
- **RF-T5.3-12:** SI falta el texto alternativo de una imagen pública, ENTONCES EL SISTEMA DEBE impedir guardar y enfocar el campo.

### 5.5 T5.4 — Menús, configuración y redirecciones

#### Reglas ubicuas
- **RF-T5.4-01:** EL SISTEMA DEBE permitir editar menús y sus ítems con orden y anidación.
- **RF-T5.4-02:** EL SISTEMA DEBE permitir editar las claves de configuración del catálogo.
- **RF-T5.4-03:** EL SISTEMA DEBE permitir crear, editar y eliminar lógicamente redirecciones.

#### Disparados por eventos
- **RF-T5.4-04:** CUANDO la persona reordena o anida ítems, EL SISTEMA DEBE guardar el nuevo orden y rechazar ciclos.
- **RF-T5.4-05:** CUANDO la persona guarda una configuración con un valor inválido, EL SISTEMA DEBE rechazarla y explicar el formato esperado.
- **RF-T5.4-06:** CUANDO la persona define una redirección con origen ya existente, EL SISTEMA DEBE impedir el duplicado.

#### Basados en estado
- **RF-T5.4-07:** MIENTRAS una redirección esté eliminada, EL SISTEMA DEBE ofrecer su restauración.
- **RF-T5.4-08:** MIENTRAS una configuración no admita borrado, EL SISTEMA DEBE impedir la acción de eliminar.

#### Respuestas a errores
- **RF-T5.4-09:** SI una redirección genera un ciclo, ENTONCES EL SISTEMA DEBE impedir guardarla y señalarlo.
- **RF-T5.4-10:** SI una URL de menú o configuración no es válida, ENTONCES EL SISTEMA DEBE mostrar el error junto al campo.

### 5.6 T5.5 — Galerías, eventos, FAQ y participación

#### Reglas ubicuas
- **RF-T5.5-01:** EL SISTEMA DEBE permitir gestionar galerías y sus imágenes.
- **RF-T5.5-02:** EL SISTEMA DEBE permitir gestionar eventos con fechas y lugar.
- **RF-T5.5-03:** EL SISTEMA DEBE permitir gestionar preguntas frecuentes y su orden.
- **RF-T5.5-04:** EL SISTEMA DEBE permitir gestionar los contenidos de participación existentes sin crear tablas nuevas.

#### Disparados por eventos
- **RF-T5.5-05:** CUANDO la persona agrega una imagen a una galería, EL SISTEMA DEBE exigir un medio público con texto alternativo.
- **RF-T5.5-06:** CUANDO la persona guarda un evento con fin anterior al inicio, EL SISTEMA DEBE impedir el guardado.

#### Basados en estado
- **RF-T5.5-07:** MIENTRAS una galería esté eliminada, EL SISTEMA DEBE ofrecer su restauración.
- **RF-T5.5-08:** MIENTRAS una pregunta frecuente esté eliminada, EL SISTEMA DEBE ofrecer su restauración.

#### Respuestas a errores
- **RF-T5.5-09:** SI una imagen no tiene texto alternativo, ENTONCES EL SISTEMA DEBE impedir asociarla a una galería pública.

### 5.7 T5.6 — Normatividad, contratación y convenios

#### Reglas ubicuas
- **RF-T5.6-01:** EL SISTEMA DEBE permitir gestionar normas y proyectos normativos.
- **RF-T5.6-02:** EL SISTEMA DEBE permitir moderar comentarios normativos pendientes.
- **RF-T5.6-03:** EL SISTEMA DEBE permitir gestionar contratos, convenios y sus documentos.

#### Disparados por eventos
- **RF-T5.6-04:** CUANDO la persona aprueba o rechaza un comentario, EL SISTEMA DEBE actualizar su estado y registrar auditoría.
- **RF-T5.6-05:** CUANDO la persona adjunta un documento contractual, EL SISTEMA DEBE asociarlo al contrato y reflejarlo en el detalle.

#### Basados en estado
- **RF-T5.6-06:** MIENTRAS un comentario esté aprobado o rechazado, EL SISTEMA DEBE impedir volver a moderarlo.
- **RF-T5.6-07:** MIENTRAS una norma o contrato esté eliminado, EL SISTEMA DEBE ofrecer su restauración.

#### Respuestas a errores
- **RF-T5.6-08:** SI faltan datos obligatorios de una norma o contrato, ENTONCES EL SISTEMA DEBE impedir el guardado y señalar los campos.

### 5.8 T5.7 — Planeación, presupuesto, informes, proyectos y datos abiertos

#### Reglas ubicuas
- **RF-T5.7-01:** EL SISTEMA DEBE permitir gestionar planes, informes, proyectos y datasets.
- **RF-T5.7-02:** EL SISTEMA DEBE permitir gestionar los ítems de presupuesto.
- **RF-T5.7-03:** EL SISTEMA DEBE permitir gestionar los recursos de un dataset.

#### Disparados por eventos
- **RF-T5.7-04:** CUANDO la persona agrega un ítem de presupuesto, EL SISTEMA DEBE validar concepto y valor.
- **RF-T5.7-05:** CUANDO la persona agrega un recurso de dataset, EL SISTEMA DEBE aceptar URL o medio y exigir formato.

#### Basados en estado
- **RF-T5.7-06:** MIENTRAS exista un presupuesto para un año, EL SISTEMA DEBE impedir crear un duplicado para el mismo año.
- **RF-T5.7-07:** MIENTRAS un plan, informe, proyecto o dataset esté eliminado, EL SISTEMA DEBE ofrecer su restauración.

#### Respuestas a errores
- **RF-T5.7-08:** SI un valor monetario no es válido, ENTONCES EL SISTEMA DEBE impedir el guardado y explicar el formato.

### 5.9 T5.8 — Usuarios, roles y auditoría

#### Reglas ubicuas
- **RF-T5.8-01:** EL SISTEMA DEBE permitir listar, crear, editar, desactivar y reactivar usuarios.
- **RF-T5.8-02:** EL SISTEMA DEBE permitir asignar roles y solicitar restablecimiento de contraseña.
- **RF-T5.8-03:** EL SISTEMA DEBE permitir gestionar roles y sus permisos.
- **RF-T5.8-04:** EL SISTEMA DEBE permitir consultar el registro de auditoría con filtros.

#### Disparados por eventos
- **RF-T5.8-05:** CUANDO la persona crea un usuario, EL SISTEMA DEBE mostrar la contraseña temporal una sola vez.
- **RF-T5.8-06:** CUANDO la persona desactiva un usuario, EL SISTEMA DEBE revocar sus sesiones.

#### Basados en estado
- **RF-T5.8-07:** MIENTRAS la persona sea el único administrador activo, EL SISTEMA DEBE impedir su desactivación o cambio de rol.
- **RF-T5.8-08:** MIENTRAS un rol sea del sistema, EL SISTEMA DEBE impedir su eliminación.
- **RF-T5.8-09:** MIENTRAS un permiso esté asignado a un rol, EL SISTEMA DEBE impedir su eliminación.

#### Respuestas a errores
- **RF-T5.8-10:** SI se intenta una operación protegida sobre el último administrador, ENTONCES EL SISTEMA DEBE impedirla y explicar la causa.
- **RF-T5.8-11:** SI la auditoría no tiene resultados con los filtros, ENTONCES EL SISTEMA DEBE mostrar el estado sin datos.

### 5.10 T5.9 — PQRSD bandeja y respuestas

#### Reglas ubicuas
- **RF-T5.9-01:** EL SISTEMA DEBE listar PQRSD con filtros y paginación.
- **RF-T5.9-02:** EL SISTEMA DEBE mostrar el detalle completo de una PQRSD.
- **RF-T5.9-03:** EL SISTEMA DEBE permitir asignar responsables.
- **RF-T5.9-04:** EL SISTEMA DEBE permitir responder públicamente y registrar notas internas.
- **RF-T5.9-05:** EL SISTEMA DEBE permitir cambiar de estado según el flujo permitido.
- **RF-T5.9-06:** EL SISTEMA DEBE permitir prorrogar el plazo una sola vez.
- **RF-T5.9-07:** EL SISTEMA DEBE permitir exportar el listado a CSV.

#### Disparados por eventos
- **RF-T5.9-08:** CUANDO la persona responde públicamente una PQRSD abierta, EL SISTEMA DEBE marcarla como respondida.
- **RF-T5.9-09:** CUANDO la persona asigna una PQRSD radicada, EL SISTEMA DEBE marcarla como asignada.
- **RF-T5.9-10:** CUANDO la persona exporta, EL SISTEMA DEBE descargar un CSV con los filtros aplicados.

#### Basados en estado
- **RF-T5.9-11:** MIENTRAS una PQRSD esté vencida, EL SISTEMA DEBE destacarla visualmente y permitir responder o cerrar.
- **RF-T5.9-12:** MIENTRAS una PQRSD esté cerrada, EL SISTEMA DEBE impedir nuevas respuestas.

#### Respuestas a errores
- **RF-T5.9-13:** SI se intenta cerrar sin respuesta pública, ENTONCES EL SISTEMA DEBE impedir la transición y explicar el motivo.
- **RF-T5.9-14:** SI se intenta prorrogar una PQRSD ya prorrogada o vencida, ENTONCES EL SISTEMA DEBE impedir la acción.
- **RF-T5.9-15:** SI la respuesta pública falla, ENTONCES EL SISTEMA DEBE conservar el texto y permitir reintentar.

### 5.11 T5.10 — Reportes de cumplimiento y Transparencia

#### Reglas ubicuas
- **RF-T5.10-01:** EL SISTEMA DEBE mostrar un panel de cumplimiento con PQRSD, enlaces y contenido publicado.
- **RF-T5.10-02:** EL SISTEMA DEBE permitir gestionar las secciones e ítems de Transparencia.
- **RF-T5.10-03:** EL SISTEMA DEBE indicar secciones de Transparencia sin ítems o marcadas “no aplica”.

#### Disparados por eventos
- **RF-T5.10-04:** CUANDO la persona ejecuta la verificación de enlaces, EL SISTEMA DEBE mostrar origen, destino y estado de cada enlace roto.
- **RF-T5.10-05:** CUANDO la persona cambia el orden de ítems de Transparencia, EL SISTEMA DEBE guardar el nuevo orden.

#### Basados en estado
- **RF-T5.10-06:** MIENTRAS una sección de Transparencia esté marcada “no aplica”, EL SISTEMA DEBE exigir y mostrar su justificación.
- **RF-T5.10-07:** MIENTRAS no haya enlaces rotos, EL SISTEMA DEBE mostrar un estado de conformidad.

#### Respuestas a errores
- **RF-T5.10-08:** SI la verificación de enlaces falla por falta de conexión, ENTONCES EL SISTEMA DEBE mostrar un error con opción de reintentar.
- **RF-T5.10-09:** SI una sección de Transparencia no se puede eliminar, EL SISTEMA DEBE impedir la acción y explicar que es estructural.

## 6. Criterios de Aceptación

- [ ] Un administrador puede ingresar, completar MFA, cambiar su contraseña obligatoria y cerrar sesión.
- [ ] El panel muestra solo las secciones permitidas y bloquea accesos por URL sin permiso.
- [ ] Páginas y noticias se pueden crear, editar, programar, publicar, despublicar, previsualizar, eliminar y restaurar.
- [ ] Documentos admiten archivo, versiones y descarga; los medios exigen texto alternativo y permiten editar metadatos.
- [ ] Menús, configuración y redirecciones se administran con validaciones y restauración.
- [ ] Galerías, eventos, FAQ y participación se operan sin crear tablas nuevas.
- [ ] Normas, comentarios normativos, contratos, convenios y documentos contractuales se administran.
- [ ] Planes, presupuestos, informes, proyectos, datasets y recursos se administran.
- [ ] Usuarios, roles, permisos y auditoría funcionan con las protecciones del último administrador.
- [ ] PQRSD: asignación, respuesta pública, nota interna, estados, prórroga, adjuntos, exportación y vencimientos funcionan.
- [ ] El panel de cumplimiento muestra PQRSD, enlaces rotos, contenido publicado y cobertura de Transparencia.
- [ ] Todas las pantallas pasan axe sin violaciones críticas y son operables por teclado.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm openapi:check` y los E2E de flujos críticos pasan.

## 7. Dudas Abiertas / Pendientes

- [ ] [NECESITA ACLARACIÓN] La asignación de PQRSD a usuarios distintos de `admin` requiere que esos usuarios tengan `pqrsd:write`; hoy no hay roles semilla. Se resolverá mostrando únicamente usuarios elegibles y documentando el requisito.
- [ ] [NECESITA ACLARACIÓN] La Fase 4 no asignó explícitamente la gestión de Transparencia a una tarea; esta spec la ubica en T5.10.
- [ ] [NECESITA ACLARACIÓN] El editor HTML asistido no sanea HTML en el cliente; se apoya en el contrato y en el render del portal. Si se requiere sanitización fuerte, será una tarea adicional.
