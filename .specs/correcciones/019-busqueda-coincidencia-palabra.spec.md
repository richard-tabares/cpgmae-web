# Spec: 019 — Búsqueda por coincidencia parcial en el portal público

## 1. Contexto y Objetivo

El buscador del portal público exige coincidencia exacta de palabras completas, por lo que un término parcial o escrito sin tildes no recupera contenidos relacionados. El objetivo es que el campo de búsqueda encuentre resultados por coincidencia parcial dentro de las palabras, sin distinguir mayúsculas ni tildes, sobre título, resumen y cuerpo, conservando filtros y resaltado.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como visitante quiero que el buscador encuentre contenidos al escribir parte de una palabra o sin tildes para localizar información sin conocer el término exacto.
- **Historia Secundaria:** Como visitante quiero ver primero los resultados cuya coincidencia aparece en el título para identificar más rápido el contenido relevante.
- **Fuera de Alcance (Out of Scope):**
  - Búsqueda con tolerancia a errores ortográficos (difusa/fuzzy).
  - Sinónimos, corrección ortográfica o expansión semántica.
  - Campos de búsqueda del panel administrativo.
  - Cambios a los filtros existentes (tipo, sección, categoría, año, fechas), a la ruta de búsqueda o al esquema de respuesta.
  - Búsqueda en campos distintos de título, resumen y cuerpo.
  - Reindexación histórica o modificaciones manuales a `search_documents`.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** Se conserva el formulario y el aviso de mínimo dos caracteres o filtro.
  - **Cargando:** Renderizado en servidor; sin cambio.
  - **Éxito:** Lista de resultados con total; coincidencias en título primero; fragmento resaltado marca la coincidencia parcial conservando mayúsculas y tildes originales.
  - **Sin Datos (Empty):** Se conserva el estado “No se encontraron resultados” cuando ningún término coincide parcialmente.
  - **Error:** Se conserva la alerta actual ante fallo de la API.
- **Accesibilidad:** El resaltado usa el elemento semántico `<mark>` y no muestra etiquetas HTML como texto; se conservan etiquetas, foco y anuncios existentes.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Texto (`q`):** Opcional. Se recorta; máximo 200 caracteres; mínimo 2 caracteres cuando no hay filtros. Se divide en términos por espacios. Cada término se compara como texto literal.
  - **Coincidencia:** Parcial dentro de cualquier palabra, sin distinguir mayúsculas ni tildes. `%`, `_` y `\` se tratan como caracteres literales.
  - **Combinación de términos:** Al menos un término debe coincidir parcialmente (OR).
  - **Campos evaluados:** Título, resumen y cuerpo del contenido.
  - **Filtros:** Se combinan con AND respecto a la condición de texto.
- **Respuestas Esperadas:** Se mantiene el contrato actual de búsqueda; `highlight` contiene solo marcas `<mark>` seguras o el fragmento plano.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE encontrar contenidos por coincidencia parcial de un término dentro de cualquier palabra, sin distinguir mayúsculas ni tildes.
- **RF-02:** EL SISTEMA DEBE evaluar la coincidencia parcial sobre título, resumen y cuerpo del contenido.
- **RF-03:** EL SISTEMA DEBE tratar `%`, `_` y `\` del término como caracteres literales.

### Disparados por Eventos (Event-driven)

- **RF-04:** CUANDO el usuario envía una búsqueda con varios términos, EL SISTEMA DEBE devolver contenidos que coincidan parcialmente con al menos uno de los términos.
- **RF-05:** CUANDO se obtienen resultados, EL SISTEMA DEBE ordenar primero los contenidos con coincidencia en el título.
- **RF-06:** CUANDO un resultado coincide, EL SISTEMA DEBE incluir un fragmento con la coincidencia resaltada en `<mark>` conservando el texto original.
- **RF-07:** CUANDO se aplica un filtro junto con texto, EL SISTEMA DEBE exigir que se cumpla el filtro y la coincidencia de texto.

### Basados en Estado (State-driven)

- **RF-08:** MIENTRAS el resultado tenga coincidencia en el título, LA INTERFAZ DEBE mostrarlo antes que los resultados con coincidencia solo en resumen o cuerpo.
- **RF-09:** MIENTRAS no se aplique texto, EL SISTEMA DEBE conservar la búsqueda actual solo por filtros.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-10:** SI ningún término coincide parcialmente, ENTONCES EL SISTEMA DEBE devolver cero resultados con facetas vacías.
- **RF-11:** SI el texto tiene un solo carácter sin filtros, ENTONCES EL SISTEMA DEBE conservar el error de validación actual.
- **RF-12:** SI la búsqueda falla, ENTONCES LA INTERFAZ DEBE conservar la alerta de error actual.

### Funciones Opcionales / Condicionales

- **RF-13:** DONDE el texto contenga varias palabras y una de ellas coincida en el título, EL SISTEMA DEBE considerar esa coincidencia para priorizar el resultado.

## 6. Criterios de Aceptación

- [x] `q=transp` devuelve contenidos que contienen palabras con la coincidencia parcial, como “Transparencia”.
- [x] `q=participacion` devuelve “Participación ciudadana”.
- [x] `q=informe presupuesto` devuelve contenidos que coinciden parcialmente con al menos uno de los términos.
- [x] Los resultados con coincidencia en el título aparecen antes que los de coincidencia solo en resumen o cuerpo.
- [x] Los filtros existentes se siguen aplicando y las facetas corresponden a los resultados filtrados.
- [x] Un término compuesto solo por `%` o `_` no actúa como comodín.
- [x] Sin coincidencia parcial se devuelven cero resultados y facetas vacías.
- [x] El resaltado marca la coincidencia parcial conservando mayúsculas y tildes, sin mostrar HTML crudo.
- [x] Se conservan la validación de mínimo dos caracteres y el manejo de errores.
- [x] Pasan lint, typecheck, pruebas unitarias, pruebas de integración y build.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: coincidencia parcial sin tildes, sin fuzzy; combinación OR de términos; búsqueda en título, resumen y cuerpo con prioridad de título; solo portal público; conservar filtros y resaltado parcial; reemplazo de la búsqueda full-text actual.
