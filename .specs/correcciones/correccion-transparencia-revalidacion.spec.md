# Spec: 001 — Actualización inmediata del portal y asociación de contenidos en Transparencia

## 1. Contexto y Objetivo

En el panel administrativo, algunos cambios guardados (por ejemplo, el nombre de una sección de Transparencia) sí persisten en la base de datos pero el portal público sigue mostrando información anterior durante varios minutos. El defecto también afecta a otras secciones del portal y no solo a Transparencia. Además, al intentar asociar un contenido a una sección de Transparencia, el panel muestra el error "El contenido no existe, está eliminado o no publicado" aunque el contenido sí existe.

El objetivo es que todo cambio confirmado en el panel se refleje en la siguiente carga de cualquier página pública afectada, tanto en desarrollo local como en producción, sin ventanas de desactualización. También que el administrador pueda asociar a Transparencia cualquier contenido activo de los tipos permitidos, independientemente de si está en borrador, programado o publicado, manteniendo que el portal solo exhiba contenido público y publicado.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que los cambios que guardo en el panel se vean inmediatamente en el portal y poder asociar cualquier contenido activo a Transparencia para mantener la información pública actualizada sin errores ni esperas.
- **Historias Secundarias:**
  - Como administrador quiero buscar y seleccionar contenido activo de un tipo determinado, viendo su estado y fecha, para asociarlo a una sección de Transparencia.
  - Como visitante quiero ver siempre la versión más reciente de la información pública después de que el administrador la actualice.
- **Fuera de Alcance (Out of Scope):**
  - Rediseño visual o cambios de navegación del portal o del panel.
  - Cambios en autenticación, permisos o protección CSRF.
  - Nuevos tipos de contenido distintos de los ocho soportados actualmente en Transparencia.
  - Cambios en las reglas de borrado lógico, restauración o auditoría.
  - Migración o corrección de datos existentes.
  - Optimización de rendimiento o configuración de caché/CDN de infraestructura.
  - Creación de nuevos estados editoriales en los módulos que hoy no los manejan.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El diálogo de agregar ítem muestra selector de sección, selector de tipo de contenido, campo de búsqueda y lista vacía de resultados.
  - **Cargando:** Mientras se busca contenido o se guarda una asociación, se muestra indicador de carga y se impiden envíos duplicados.
  - **Éxito:** Al guardar una sección, asociar, reordenar o retirar un ítem, se muestra confirmación y el listado administrativo se actualiza. La siguiente carga pública refleja el cambio.
  - **Sin Datos (Empty):** Si la búsqueda de contenido activo no devuelve resultados, se informa que no se encontró contenido activo del tipo seleccionado.
  - **Error:** Los errores de validación se muestran junto al campo correspondiente; los errores de contenido inexistente o eliminado se explican en español sin indicar "no publicado" cuando el contenido sí está activo pero en borrador o programado.
- **Selector de contenido:**
  - Cada resultado muestra título, tipo, estado (borrador, programado o publicado/sin fecha según corresponda) y fecha de publicación cuando exista.
  - Debe permitirse seleccionar contenido en borrador, programado o publicado.
  - Se informa que el contenido en borrador o programado solo será visible en el portal cuando esté publicado.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Sección:** obligatoria; se conservan las reglas actuales de nombre y descripción.
  - **Tipo de contenido:** obligatorio; uno de los ocho tipos soportados por Transparencia.
  - **Contenido seleccionado:** obligatorio; debe existir y no estar eliminado lógicamente. Puede estar en borrador, programado o publicado.
  - **Duplicados:** un mismo contenido no puede asociarse dos veces a la misma sección.
  - **Visibilidad pública:** solo se muestran contenidos cuya fecha de publicación sea nula o anterior/igual al momento actual; para documentos además el archivo debe ser público y no estar eliminado.
- **Respuestas Esperadas:**
  - La búsqueda administrativa devuelve una lista de contenidos activos con identificador del contenido, tipo, título, estado, fecha de publicación y URL.
  - Al asociar se conserva el identificador real del contenido, no el identificador interno del índice de búsqueda.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE reflejar en la siguiente petición a cualquier página pública afectada todo cambio persistido desde el panel, sin ventana de datos desactualizados, tanto en desarrollo local como en producción.
- **RF-02:** EL SISTEMA DEBE cubrir todos los tipos de contenido públicos: páginas, noticias, documentos, eventos, preguntas frecuentes, galerías, menús, configuración, redirecciones, transparencia, normas, contratos, planes, presupuestos, informes, proyectos, datasets, búsqueda y sitemap.
- **RF-03:** EL SISTEMA DEBE permitir asociar a una sección de Transparencia cualquier contenido activo de los tipos soportados, sin importar si está en borrador, programado o publicado.
- **RF-04:** EL SISTEMA DEBE mostrar en el portal únicamente contenido asociado a Transparencia que esté publicado y sea públicamente visible.
- **RF-05:** EL SISTEMA DEBE conservar los permisos existentes de lectura y escritura de Transparencia y del resto del panel.

### Disparados por Eventos (Event-driven)

- **RF-06:** CUANDO un administrador guarda cambios en una sección de Transparencia, reordena o retira ítems, LA SIGUIENTE CARGA DEL PORTAL DEBE mostrar el estado actualizado.
- **RF-07:** CUANDO un administrador crea, edita, publica, despublica, elimina o restaura cualquier contenido, LA SIGUIENTE CARGA DE LAS VISTAS PÚBLICAS AFECTADAS DEBE mostrar el estado actualizado.
- **RF-08:** CUANDO un administrador busca contenido en el diálogo de agregar ítem, EL SISTEMA DEBE listar contenido activo del tipo seleccionado con su título, estado y fecha de publicación.
- **RF-09:** CUANDO un administrador selecciona un contenido activo y confirma la asociación, EL SISTEMA DEBE crear el ítem usando el identificador real del contenido y mostrar confirmación.
- **RF-10:** CUANDO un contenido programado alcanza su fecha y hora de publicación, LA SIGUIENTE CARGA DEL PORTAL DEBE mostrarlo automáticamente sin acción adicional del administrador.
- **RF-11:** CUANDO un administrador edita el título, nombre o descripción de una sección de Transparencia, LA SIGUIENTE CARGA DE LA PORTADA Y DEL DETALLE DE TRANSPARENCIA DEBE mostrar los datos actualizados.

### Basados en Estado (State-driven)

- **RF-12:** MIENTRAS un contenido asociado esté en borrador o programado, EL SISTEMA DEBE mantenerlo asociado en el panel pero no mostrarlo en el portal público.
- **RF-13:** MIENTRAS una operación de búsqueda o guardado esté en curso, EL SISTEMA DEBE indicar carga y evitar envíos duplicados.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-14:** SI el contenido seleccionado no existe o está eliminado lógicamente, ENTONCES EL SISTEMA DEBE rechazar la asociación con un mensaje en español que indique que el contenido no existe o está eliminado.
- **RF-15:** SI el contenido está activo pero en borrador o programado, ENTONCES EL SISTEMA NO DEBE responder con el error "no publicado" al asociarlo.
- **RF-16:** SI el contenido ya está asociado a la sección, ENTONCES EL SISTEMA DEBE rechazar la operación e informar que ya está asociado.
- **RF-17:** SI un contenido asociado se elimina lógicamente o deja de ser públicamente visible, ENTONCES LA SIGUIENTE CARGA DEL PORTAL NO DEBE mostrarlo y el panel DEBE permitir retirar el ítem.
- **RF-18:** SI una búsqueda de contenido activo no tiene resultados, ENTONCES EL SISTEMA DEBE mostrar un estado vacío con texto explicativo.

### Funciones Opcionales / Condicionales

- **RF-19:** DONDE el contenido seleccionado no tenga fecha de publicación definida, EL SISTEMA DEBE conservar la regla de visibilidad pública ya vigente para su tipo de contenido.

## 6. Criterios de Aceptación

- [ ] Al editar el nombre, descripción o "no aplica" de una sección de Transparencia, la siguiente carga de `/transparencia` y `/transparencia/[code]` muestra el cambio en local y producción.
- [ ] Al crear, editar, publicar, despublicar, eliminar o restaurar una página, noticia, documento, norma, contrato, plan, informe, proyecto, evento, FAQ, galería, menú, configuración, redirección, presupuesto o dataset, la siguiente carga de sus vistas públicas, búsqueda y sitemap refleja el cambio.
- [ ] Asociar contenido en borrador, programado y publicado a una sección de Transparencia funciona desde el panel sin el error "no publicado".
- [ ] El contenido en borrador o programado asociado no aparece en el portal hasta su publicación.
- [ ] El contenido programado aparece automáticamente en la siguiente carga cuando llega su fecha.
- [ ] El contenido eliminado deja de mostrarse en el portal y ya no puede asociarse nuevamente; si ya estaba asociado, el panel permite retirarlo.
- [ ] Asociar un contenido duplicado a la misma sección muestra conflicto.
- [ ] La búsqueda del selector muestra contenido activo con estado y fecha, y sin resultados muestra estado vacío.
- [ ] Existen pruebas automatizadas de regresión que fallan con los defectos originales y pasan con la corrección.
- [ ] Lint, typecheck, pruebas, build y verificación OpenAPI pasan.

## 7. Dudas Abiertas / Pendientes

Sin dudas abiertas. Decisiones confirmadas: actualización inmediata en local y producción; alcance para todos los contenidos; asociación de contenido activo en borrador, programado y publicado; ubicación en `.specs/correcciones/`.
