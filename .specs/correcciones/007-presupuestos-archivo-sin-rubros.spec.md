# Spec: 007 — Presupuestos con archivo adjunto y sin gestión de rubros

## 1. Contexto y Objetivo

La sección de Presupuestos del panel administrativo solo permite registrar el año y notas, y gestiona los rubros en una sección aparte con totales calculados. Como en las secciones de Planes, Proyectos e Informes, el presupuesto se publica habitualmente como un archivo (PDF, DOCX o XLSX). El objetivo es simplificar Presupuestos para que se administre con año, notas y un archivo obligatorio, se publique el enlace de descarga en el portal y se retire la gestión de rubros y la tabla pública, conservando compatibilidad con los datos y endpoints existentes.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero crear y editar presupuestos cargando un archivo como en Planes y Proyectos, para publicar el documento del presupuesto sin gestionar rubros manualmente.
- **Historias Secundarias:**
  - Como visitante del portal quiero descargar el archivo del presupuesto desde su página de detalle.
  - Como administrador quiero poder reemplazar o quitar el documento asociado al editar un presupuesto.
- **Fuera de Alcance (Out of Scope):**
  - Eliminar la tabla `budget_items`, los endpoints de rubros ni los datos existentes; se conservan por compatibilidad.
  - Cambiar las rutas públicas ni los permisos de presupuestos.
  - Modificar la búsqueda, la generación de URLs o las redirecciones de presupuestos.
  - Cambiar los campos `approvedTotal` y `executedTotal` existentes en contratos o API.
  - Migrar o completar archivos de presupuestos ya existentes.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El formulario de presupuesto muestra Año, Notas y la sección "Documento del presupuesto" con el campo de archivo.
  - **Creación sin archivo:** Al intentar guardar sin archivo se bloquea el envío y se muestra "Adjunta el documento del presupuesto.".
  - **Edición con documento:** Se indica que hay documento asociado y se permite reemplazarlo o quitarlo antes de guardar.
  - **Edición sin documento:** Se exige seleccionar un archivo para guardar.
  - **Cargando:** Los campos y botones se deshabilitan durante el guardado; el botón muestra su estado de carga existente.
  - **Éxito:** Se crea o actualiza el presupuesto con el `mediaId` del archivo y se conserva el comportamiento actual de toast, redirección y refresco.
  - **Error:** Se conservan los mensajes de validación de año, notas y errores de API.
- **Listado administrativo:** Muestra Año, Notas y Acciones; se retiran las columnas Aprobado y Ejecutado.
- **Página de edición:** Muestra el formulario del presupuesto sin la sección de rubros; si está retirado, indica que debe restaurarse para editar sus datos.
- **Portal público:** El detalle del presupuesto muestra el año, las notas (si existen) y el enlace "Descargar presupuesto" cuando hay archivo; no muestra totales ni tabla de rubros.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **mediaId:** UUID nullable en respuestas; opcional en creación/actualización de API. En el formulario web es obligatorio tener un archivo seleccionado o un `mediaId` existente.
  - **Archivo:** PDF, DOCX o XLSX, máximo 20 MB, usando la carga de medios existente (`uploadAdminMedia`).
  - **Validación API:** si se envía `mediaId`, el medio debe existir y ser de tipo `document`; al asociarse se marca con visibilidad pública.
  - **Año:** entero entre 1900 y 2100, único como hasta ahora.
  - **Notas:** texto opcional, máximo 3000 caracteres.
- **Respuestas Esperadas:** `budgetSchema`, `budgetListResponseSchema` y `budgetResponseSchema` incluyen `mediaId`. Se conservan `approvedTotal`, `executedTotal` e `items` para compatibilidad.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE exigir un archivo asociado para crear o guardar un presupuesto desde el panel administrativo.
- **RF-02:** EL SISTEMA DEBE aceptar archivos PDF, DOCX o XLSX de hasta 20 MB para el presupuesto.
- **RF-03:** EL SISTEMA DEBE validar en la API que el `mediaId` del presupuesto corresponda a un medio de tipo documento.

### Disparados por Eventos (Event-driven)
- **RF-04:** CUANDO el administrador guarda un presupuesto sin archivo ni documento asociado, EL SISTEMA DEBE bloquear el envío y mostrar "Adjunta el documento del presupuesto.".
- **RF-05:** CUANDO el administrador crea un presupuesto con archivo, EL SISTEMA DEBE subir el archivo y enviar `mediaId` en `POST /admin/budgets`.
- **RF-06:** CUANDO el administrador edita un presupuesto y reemplaza el archivo, EL SISTEMA DEBE subir el nuevo archivo y enviar el nuevo `mediaId` en `PATCH /admin/budgets/:id`.
- **RF-07:** CUANDO el administrador quita el documento sin seleccionar otro archivo, EL SISTEMA DEBE exigir un archivo antes de guardar.
- **RF-08:** CUANDO el visitante abre el detalle público de un presupuesto con archivo, EL SISTEMA DEBE mostrar el enlace "Descargar presupuesto".

### Basados en Estado (State-driven)
- **RF-09:** MIENTRAS el presupuesto tenga un documento asociado, LA INTERFAZ DEBE indicar que existe y permitir reemplazarlo o quitarlo.
- **RF-10:** MIENTRAS el presupuesto esté en edición, LA INTERFAZ NO DEBE mostrar gestión de rubros ni totales.
- **RF-11:** MIENTRAS el presupuesto no tenga archivo, EL PORTAL PÚBLICO NO DEBE mostrar el enlace de descarga ni la tabla de rubros.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-12:** SI la API recibe un `mediaId` inexistente o que no es documento, ENTONCES EL SISTEMA DEBE responder con error de validación.
- **RF-13:** SI falla la carga del archivo o el guardado, ENTONCES EL SISTEMA DEBE conservar los datos del formulario y mostrar el error correspondiente.

## 6. Criterios de Aceptación

- [x] El formulario de presupuesto permite cargar un archivo obligatorio y guarda `mediaId`.
- [x] Al editar se puede reemplazar o quitar el documento; sin archivo no se guarda.
- [x] La API valida y publica el documento asociado al presupuesto.
- [x] El listado administrativo no muestra totales y la edición no muestra rubros.
- [x] El portal público muestra el enlace de descarga y no muestra la tabla de rubros ni totales.
- [x] Contratos, API y frontend compilan; OpenAPI actualizado; pruebas pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna.
