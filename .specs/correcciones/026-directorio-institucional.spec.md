# Spec: 026 — Directorio institucional

## 1. Contexto y Objetivo

La entidad requiere publicar y administrar un directorio institucional de contactos por dependencia. La nueva sección debe estar disponible como subítem del menú Institucional en el portal público y como ítem del grupo Contenido en el panel administrativo, inmediatamente después de Participación. Esto permite que la ciudadanía consulte los datos de contacto vigentes y que el equipo administrativo mantenga el directorio actualizado sin depender de páginas de contenido genéricas.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal (Admin):** Como administrador quiero crear, editar, reordenar, retirar y restaurar registros del directorio institucional para mantener actualizada la información de contacto de cada dependencia.
- **Historia Pública:** Como visitante quiero consultar el directorio institucional desde el menú Institucional para conocer los datos de contacto de las dependencias.
- **Fuera de Alcance (Out of Scope):**
  - Búsqueda o filtros en la vista pública o en el listado administrativo.
  - Agrupación visual de registros por dependencia.
  - Integración de los registros con el buscador global.
  - Eliminación física de registros.
  - Carga masiva, importación o exportación de datos.
  - Asociación de imágenes, mapas, documentos o redes sociales.
  - Enlace del directorio en el menú del pie de página.
  - Gestión de múltiples sedes o jerarquías de dependencias.

## 3. Especificación de UI / UX (Estados de la Interfaz)

### Portal público — `/institucional/directorio`

- **Inicial / Por defecto:** Se muestra el encabezado “Directorio institucional” y el listado de registros activos ordenados por posición. Cada registro se presenta como una tarjeta independiente con dependencia, nombre, dirección cuando exista, teléfono y email.
- **Cargando:** La página muestra el estado de carga definido por el portal mientras se obtienen los datos.
- **Éxito:** Los registros activos se muestran como tarjetas; el teléfono y el email se presentan como enlaces de contacto.
- **Sin Datos (Empty):** Se muestra un estado vacío indicando que aún no hay registros publicados en el directorio institucional.
- **Error:** Se muestra un mensaje de error indicando que no fue posible cargar el directorio, con un enlace para reintentar la carga.
- **Accesibilidad:** Un solo `h1`; cada tarjeta usa un encabezado `h2` con la dependencia; los enlaces de teléfono y email tienen texto descriptivo; la información se presenta en HTML semántico.

### Menú público

- “Directorio institucional” aparece como subítem del menú “Institucional” en la cabecera del portal.
- El subítem navega a `/institucional/directorio`.

### Panel administrativo — `/gestion/contenido/directorio`

- **Inicial / Por defecto:** Se muestra el formulario de creación para usuarios con permiso de escritura y el listado de registros ordenado por posición.
- **Cargando:** Los botones de envío, edición, retiro, restauración y reordenamiento se deshabilitan y muestran su estado de carga mientras se ejecuta la operación.
- **Éxito:** Al crear, editar, retirar, restaurar o reordenar se muestra una notificación y el listado se actualiza.
- **Sin Datos (Empty):** Se muestra un estado vacío indicando que no existen registros y, si el usuario puede escribir, que cree el primero.
- **Error:** Los errores de validación se muestran bajo cada campo; los errores de red o servidor se muestran mediante alerta o notificación.
- **Solo lectura:** Los usuarios con permiso de lectura y sin permiso de escritura ven el listado sin formulario ni acciones de modificación.
- **Crear/editar:** Formulario con dependencia, nombre, dirección, teléfono y email. La edición se realiza en un diálogo con los datos precargados.
- **Retirar:** Diálogo de confirmación que indica que el registro dejará de mostrarse en el portal y podrá restaurarse.
- **Accesibilidad:** Formularios con etiquetas visibles, errores asociados y foco visible; acciones por fila con nombre accesible; diálogos con título descriptivo y cierre por teclado.

### Menú administrativo

- “Directorio institucional” aparece en el grupo “Contenido” inmediatamente después de “Participación”.
- El ítem solo se muestra a usuarios con permiso de lectura del directorio.

## 4. Requerimientos de Datos y Validaciones

- **Registro del directorio:**
  - `id`: identificador único.
  - `dependencia`: obligatorio, texto recortado, máximo 200 caracteres.
  - `nombre`: obligatorio, texto recortado, máximo 200 caracteres.
  - `direccion`: opcional, texto recortado, máximo 300 caracteres.
  - `telefono`: obligatorio, texto recortado, entre 7 y 30 caracteres, compuesto por dígitos, `+`, espacios, guiones y paréntesis.
  - `email`: obligatorio, correo electrónico con formato válido, máximo 254 caracteres.
  - `position`: entero no negativo; asigna el orden de presentación.
  - `createdAt`, `updatedAt`, `deletedAt`: marcas de tiempo; `deletedAt` nulo indica registro activo.
- **Respuestas Esperadas:**
  - Registro individual con todos los campos del directorio.
  - Listado de registros activos para el portal público, ordenado por posición ascendente y luego por fecha de creación ascendente.
  - Listado administrativo de registros activos y retirados según corresponda.
- **Reglas de publicación:** Un registro creado o editado es visible de inmediato en el portal público mientras no esté retirado. Los registros retirados se excluyen del portal público y pueden restaurarse desde el panel administrativo.
- **Reordenamiento:** El orden se persiste mediante posiciones enteras no negativas. Los registros retirados no participan del orden público.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE permitir crear registros del directorio institucional con dependencia, nombre, dirección opcional, teléfono y email.
- **RF-02:** EL SISTEMA DEBE validar que dependencia, nombre, teléfono y email sean obligatorios.
- **RF-03:** EL SISTEMA DEBE validar el formato del email y el rango permitido del teléfono.
- **RF-04:** EL SISTEMA DEBE ordenar los registros activos por posición ascendente y luego por fecha de creación ascendente.
- **RF-05:** EL SISTEMA DEBE excluir del portal público los registros retirados lógicamente.
- **RF-06:** EL SISTEMA DEBE mostrar en `/institucional/directorio` cada registro activo como una tarjeta independiente con dependencia, nombre, dirección opcional, teléfono y email.
- **RF-07:** EL SISTEMA DEBE mostrar el teléfono como enlace telefónico y el email como enlace de correo.
- **RF-08:** EL SISTEMA DEBE exponer “Directorio institucional” como subítem del menú Institucional en la cabecera del portal público.
- **RF-09:** EL SISTEMA DEBE exponer “Directorio institucional” en el grupo Contenido del panel administrativo después de Participación.
- **RF-10:** EL SISTEMA DEBE restringir la consulta administrativa al permiso `directories:read` y las mutaciones al permiso `directories:write`.
- **RF-11:** EL SISTEMA DEBE registrar en auditoría las operaciones de creación, edición, retiro, restauración y reordenamiento.

### Disparados por Eventos (Event-driven)

- **RF-12:** CUANDO el administrador crea un registro con datos válidos, EL SISTEMA DEBE guardarlo con una posición asignada y mostrarlo en el listado administrativo.
- **RF-13:** CUANDO el administrador edita un registro activo con datos válidos, EL SISTEMA DEBE actualizar sus campos y reflejarlos en el portal público.
- **RF-14:** CUANDO el administrador retira un registro activo, EL SISTEMA DEBE marcarlo como retirado lógicamente y excluirlo del portal público.
- **RF-15:** CUANDO el administrador restaura un registro retirado, EL SISTEMA DEBE volver a mostrarlo en el portal público.
- **RF-16:** CUANDO el administrador reordena registros activos, EL SISTEMA DEBE persistir las nuevas posiciones y reflejar el orden en el portal público.
- **RF-17:** CUANDO el visitante accede a `/institucional/directorio`, EL SISTEMA DEBE cargar y mostrar los registros activos ordenados.

### Basados en Estado (State-driven)

- **RF-18:** MIENTRAS no existan registros activos, EL SISTEMA DEBE mostrar un estado vacío en el portal público.
- **RF-19:** MIENTRAS el usuario administrativo no tenga permiso de escritura, EL SISTEMA DEBE mostrar el listado en modo de solo lectura.
- **RF-20:** MIENTRAS una operación administrativa esté en curso, EL SISTEMA DEBE deshabilitar los controles correspondientes y mostrar retroalimentación de carga.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-21:** SI la carga del directorio público falla, ENTONCES EL SISTEMA DEBE mostrar un estado de error con opción de reintentar.
- **RF-22:** SI un formulario administrativo contiene datos inválidos, ENTONCES EL SISTEMA DEBE mostrar los errores de validación asociados a cada campo.
- **RF-23:** SI el administrador intenta editar, retirar, restaurar o reordenar un registro inexistente, ENTONCES EL SISTEMA DEBE rechazar la operación con un error uniforme.
- **RF-24:** SI el administrador intenta reordenar identificadores repetidos o registros retirados, ENTONCES EL SISTEMA DEBE rechazar la operación con error de validación.
- **RF-25:** SI el administrador intenta actualizar un registro retirado, ENTONCES EL SISTEMA DEBE rechazar la operación con conflicto.

### Funciones Opcionales / Condicionales

- **RF-26:** DONDE la dirección esté vacía, EL SISTEMA DEBE omitirla de la tarjeta pública y del listado administrativo.
- **RF-27:** DONDE el administrador incluya registros retirados en el listado, EL SISTEMA DEBE mostrarlos con estado retirado y la acción de restaurar.
- **RF-28:** DONDE el administrador envíe una posición explícita al crear un registro, EL SISTEMA DEBE respetarla si es un entero no negativo.

## 6. Criterios de Aceptación

- [x] “Directorio institucional” aparece como subítem de Institucional en el portal público y navega a `/institucional/directorio`.
- [x] “Directorio institucional” aparece en el grupo Contenido del panel administrativo inmediatamente después de Participación.
- [x] El administrador puede crear registros con dependencia, nombre, dirección opcional, teléfono y email.
- [x] El sistema rechaza registros sin dependencia, nombre, teléfono o email, emails inválidos y teléfonos fuera del formato permitido.
- [x] El administrador puede editar, retirar, restaurar y reordenar registros.
- [x] El portal público muestra únicamente registros activos como tarjetas independientes en el orden persistido.
- [x] El portal público muestra estados vacío y error cuando corresponden.
- [x] Los permisos `directories:read` y `directories:write` controlan el acceso administrativo.
- [x] Las operaciones administrativas quedan registradas en auditoría.
- [ ] Pasan lint, typecheck, pruebas unitarias, integración, OpenAPI, build y accesibilidad.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario:
  - En el portal público se ubica como subítem del menú Institucional.
  - En el panel administrativo se ubica en Contenido después de Participación.
  - Los campos son dependencia, nombre, dirección opcional, teléfono y email.
  - La vista pública usa tarjetas independientes sin agrupación.
  - Se implementa CRUD con reordenamiento, retiro lógico y restauración visibles al guardar.
  - Se crean permisos nuevos `directories:read` y `directories:write`.
  - No se incluye búsqueda ni filtros en esta iteración.
