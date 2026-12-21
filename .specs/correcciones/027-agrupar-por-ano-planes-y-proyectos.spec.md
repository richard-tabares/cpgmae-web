# Spec: 027 — Agrupación por año en Planes y Proyectos

## 1. Contexto y Objetivo

Las páginas públicas del menú **Planes y Proyectos** listan planes de acción, presupuestos, informes de gestión y proyectos sin una organización temporal homogénea. Se requiere que cada una de estas páginas agrupe sus elementos por año y que el año sea un dato explícito y obligatorio en los registros que aún no lo tienen.

El campo `year` será obligatorio para planes, proyectos e informes (presupuestos ya lo tienen). Las páginas públicas de Planes de Acción, Presupuesto, Informes de Gestión y Nuestros Proyectos mostrarán secciones por año en orden descendente. Datos abiertos queda fuera de alcance.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal (Admin):** Como administrador quiero registrar el año de cada plan, proyecto e informe para clasificarlo temporalmente.
- **Historia Pública:** Como visitante quiero ver los planes, presupuestos, informes y proyectos agrupados por año, del más reciente al más antiguo, para encontrar fácilmente la información de cada vigencia.
- **Fuera de Alcance (Out of Scope):**
  - Agrupación por año en `/datos-abiertos`.
  - Agrupación por año en el panel administrativo (allí se mantiene el listado paginado y filtrable).
  - Filtros públicos interactivos por año o patrones de acordeón para los años.
  - Cambios en el contenido de los documentos o en las reglas de publicación de medios.
  - Cambios en búsqueda global más allá de actualizar los datos de prueba y filtros existentes.

## 3. Especificación de UI / UX (Estados de la Interfaz)

### Portal público — páginas agrupadas

Páginas afectadas:

- `/planes-y-proyectos/planes`
- `/presupuesto`
- `/planes-y-proyectos/informes`
- `/planes-y-proyectos/proyectos`

- **Inicial / Por defecto:** los elementos se muestran en secciones por año, ordenadas de mayor a menor. Cada sección tiene un encabezado de año (`h2`) y los elementos conservan el orden entregado por la API (fecha descendente y creación descendente).
- **Tarjetas / listado:** cada elemento mantiene su información actual y su encabezado pasa a `h3` dentro de la sección del año.
- **Sin elementos:** se conserva el estado vacío actual de cada página.
- **Error de carga:** se conserva el comportamiento actual (lista vacía / estado vacío sin romper la página).
- **Presupuesto:** cada elemento se ubica bajo el encabezado de su `year`; el texto de la tarjeta se mantiene.
- **Accesibilidad:** cada sección usa `aria-labelledby` apuntando al identificador del encabezado de año; jerarquía `h1` (página) → `h2` (año) → `h3` (elemento); foco visible existente.

### Panel administrativo

- **Formularios de plan, proyecto e informe:** campo “Año” obligatorio, numérico, con valor inicial del año actual al crear y el valor existente al editar. Error de validación visible si falta o está fuera de rango.
- **Listados de planes, proyectos e informes:** columna “Año” visible y filtro “Año” existente operando por igualdad sobre el nuevo campo.
- **Detalles administrativos:** el encabezado muestra el año del registro.
- **Portal público — detalles:** Plan, Proyecto e Informe muestran su año en los metadatos.

## 4. Requerimientos de Datos y Validaciones

- **Campo `year`:**
  - Entero obligatorio en `plans`, `projects` y `reports`.
  - Rango permitido: `1900` a `2100`.
  - En presupuestos se conserva `year` obligatorio existente.
- **Migración `0020`:**
  - Agrega columna `year integer` a `plans`, `projects` y `reports`.
  - Backfill de registros existentes:
    - `plans`: primer año de cuatro dígitos en `period`; si no existe, año de `validity_start`; luego `validity_end`; finalmente `created_at`.
    - `reports`: primer año de cuatro dígitos en `period`; si no existe, año de `publication_date`; finalmente `created_at`.
    - `projects`: año de `start_date`; luego `end_date`; finalmente `created_at`.
  - Luego marca `year` como `NOT NULL`, agrega `CHECK between 1900 and 2100` e índice por `year`.
- **Contratos:**
  - `planSchema`, `projectSchema` y `reportSchema` incluyen `year`.
  - `createPlanSchema`, `createProjectSchema` y `createReportSchema` exigen `year`.
  - `updatePlanSchema`, `updateProjectSchema` y `updateReportSchema` aceptan `year` opcional.
  - Los query schemas mantienen `year` opcional y el filtro se aplica por igualdad sobre la columna `year` (no por periodo ni rangos de fechas).
- **API:**
  - Servicios y repositorios persisten y devuelven `year`.
  - Listados ordenan por `year` descendente y luego por el criterio actual de fecha/creación.
  - Fixtures y seeds incluyen `year`.
- **Agrupación pública:**
  - La agrupación usa exclusivamente el campo `year` de cada elemento.
  - Se cargan todas las páginas necesarias del listado para evitar cortes por paginación antes de agrupar.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE almacenar un año obligatorio para cada plan, proyecto e informe.
- **RF-02:** EL SISTEMA DEBE validar que el año sea un entero entre 1900 y 2100.
- **RF-03:** EL SISTEMA DEBE exponer el campo `year` en las respuestas de planes, proyectos e informes.
- **RF-04:** EL SISTEMA DEBE filtrar los listados por igualdad sobre el campo `year` cuando se envía el parámetro `year`.
- **RF-05:** EL SISTEMA DEBE agrupar por año los listados públicos de planes, presupuestos, informes y proyectos.
- **RF-06:** EL SISTEMA DEBE ordenar los grupos de año de mayor a menor.
- **RF-07:** EL SISTEMA DEBE mantener sin agrupación por año la página de Datos abiertos.
- **RF-08:** EL SISTEMA DEBE conservar el orden interno de los elementos dentro de cada grupo de año.

### Disparados por Eventos (Event-driven)

- **RF-09:** CUANDO el administrador crea un plan, proyecto o informe, EL SISTEMA DEBE exigir un año válido y guardarlo.
- **RF-10:** CUANDO el administrador edita un plan, proyecto o informe, EL SISTEMA DEBE permitir actualizar el año si se envía.
- **RF-11:** CUANDO el visitante carga una página pública agrupada, EL SISTEMA DEBE mostrar una sección por cada año presente con sus elementos.

### Basados en Estado (State-driven)

- **RF-12:** MIENTRAS un listado público no tenga elementos, EL SISTEMA DEBE mostrar el estado vacío existente.
- **RF-13:** MIENTRAS un listado público tenga elementos de varios años, EL SISTEMA DEBE mostrar un encabezado por año sin duplicar secciones.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-14:** SI se intenta crear un plan, proyecto o informe sin año, ENTONCES EL SISTEMA DEBE rechazarlo con error de validación.
- **RF-15:** SI se envía un año menor a 1900 o mayor a 2100, ENTONCES EL SISTEMA DEBE rechazarlo con error de validación.
- **RF-16:** SI falla la carga pública de una página agrupada, ENTONCES EL SISTEMA DEBE conservar el estado vacío actual sin errores de renderizado.
- **RF-17:** SI un registro existente no tiene periodo o fechas utilizables, ENTONCES LA MIGRACIÓN DEBE asignarle el año de su fecha de creación.

## 6. Criterios de Aceptación

- [x] `plans`, `projects` y `reports` tienen `year` entero no nulo con rango 1900–2100 e índice.
- [x] La migración backfillea los registros existentes y la aplicación arranca con el esquema actualizado.
- [x] Los formularios administrativos de plan, proyecto e informe exigen el campo Año.
- [x] Los listados administrativos muestran y filtran por Año.
- [x] `/planes-y-proyectos/planes`, `/presupuesto`, `/planes-y-proyectos/informes` y `/planes-y-proyectos/proyectos` agrupan por año descendente.
- [x] Cada grupo tiene encabezado `h2` con `aria-labelledby` y los elementos usan `h3`.
- [x] `/datos-abiertos` permanece sin cambios funcionales.
- [x] Los detalles de plan, proyecto e informe muestran su año.
- [x] Pasa la prueba de integración de planeación (`t37`) contra PostgreSQL local; la suite completa de integración presenta colisiones de fixtures preexistentes en `cpgmae_test` ajenas a este cambio.
- [x] Pasan lint, typecheck, pruebas unitarias, OpenAPI y build.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Definido con el usuario:
  - Agrupar todas las páginas del menú excepto Datos abiertos.
  - Agregar un campo año obligatorio a los registros que no lo tienen.
  - El año agrupador es el campo `year` explícito.
