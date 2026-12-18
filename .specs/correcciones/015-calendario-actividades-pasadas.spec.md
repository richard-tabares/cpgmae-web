# Spec: 015 — Calendario de actividades con actividades pasadas

## 1. Contexto y Objetivo

La sección “Calendario de actividades” de la portada muestra únicamente eventos próximos (máximo 4) y oculta las actividades ya finalizadas. El objetivo es mostrar también todas las actividades pasadas, separadas de las próximas, con indicadores de estado y un enlace a un listado completo de la agenda.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como ciudadano quiero ver en la portada tanto las próximas actividades como las ya realizadas para consultar la agenda completa de la entidad.
- **Historia Secundaria:** Como ciudadano quiero acceder a un listado completo de actividades para revisar la agenda fuera de la portada.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en `/atencion-y-servicios/citas` y en el detalle de evento.
  - Cambios en el panel administrativo.
  - Cambios en la API, contratos, base de datos o permisos.
  - Filtros, búsqueda, calendario gráfico o inscripciones.
  - Cambios en el diseño visual general del sitio.
  - Gestión de eventos desde el portal público.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** La sección muestra dos subsecciones: “Próximas” y “Actividades pasadas”.
  - **Próximas:** Lista eventos futuros y en curso ordenados del más próximo al más lejano; muestra hasta 4 en portada.
  - **Actividades pasadas:** Lista todas las actividades finalizadas ordenadas de la más reciente a la más antigua.
  - **En curso:** Evento iniciado y no finalizado dentro de “Próximas” con etiqueta visible “En curso”.
  - **Finalizada:** Evento pasado con etiqueta visible “Finalizada”.
  - **Solo una subsección con datos:** Se muestra únicamente la subsección que tiene actividades, sin mensaje vacío de la otra.
  - **Sin Datos:** Si no hay actividades próximas ni pasadas, se muestra un único estado vacío con el texto “No hay actividades registradas”.
  - **Cargando:** Sin cambios; la portada se renderiza en servidor.
  - **Error:** Si falla la consulta de una subsección, se conserva la otra; si fallan ambas, se muestra el estado vacío “No hay actividades registradas” sin romper la portada.
- **Enlace “Ver todas”:** Ubicado en el encabezado de la sección y dirige a `/eventos`.
- **Página `/eventos`:** Lista completa de la agenda en dos subsecciones, “Próximas” y “Actividades pasadas”, con los mismos indicadores y orden, estado vacío genérico y paginación cuando haya más de 20 actividades por subsección.
- **Accesibilidad:** Listas semánticas, encabezados jerárquicos sin saltos, enlaces con texto descriptivo, fechas con `<time>`, etiquetas de estado como texto visible, foco visible y sin desplazamiento horizontal.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Actividades próximas:** `period = upcoming`; orden ascendente por fecha de inicio; máximo 4 en la portada.
  - **Actividades pasadas:** `period = past`; orden descendente por fecha de inicio; todas las registradas en la portada.
  - **Estado del evento:** `upcoming`, `ongoing` o `past`; `ongoing` se muestra en “Próximas” con etiqueta “En curso”; `past` con etiqueta “Finalizada”.
  - **Datos visibles por actividad:** fecha de inicio, título enlazado al detalle y ubicación cuando exista.
  - **Tamaño de página en `/eventos`:** 20 actividades por subsección.
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API; se reutilizan `publicEventListQuerySchema` y `getEvents`.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar en la portada las subsecciones “Próximas” y “Actividades pasadas” dentro de “Calendario de actividades”.
- **RF-02:** EL SISTEMA DEBE mostrar en “Próximas” los eventos futuros y en curso ordenados del más próximo al más lejano.
- **RF-03:** EL SISTEMA DEBE mostrar en “Próximas” como máximo 4 actividades en la portada.
- **RF-04:** EL SISTEMA DEBE mostrar en “Actividades pasadas” todas las actividades finalizadas de la portada ordenadas de la más reciente a la más antigua.
- **RF-05:** EL SISTEMA DEBE mostrar la etiqueta “En curso” en las actividades iniciadas y no finalizadas.
- **RF-06:** EL SISTEMA DEBE mostrar la etiqueta “Finalizada” en las actividades pasadas.
- **RF-07:** EL SISTEMA DEBE mostrar en cada actividad la fecha de inicio, el título enlazado a su detalle y la ubicación cuando exista.
- **RF-08:** EL SISTEMA DEBE mostrar el enlace “Ver todas” en la sección “Calendario de actividades” con destino `/eventos`.
- **RF-09:** EL SISTEMA DEBE mostrar la página `/eventos` con las subsecciones “Próximas” y “Actividades pasadas”.
- **RF-10:** EL SISTEMA DEBE aplicar en `/eventos` los mismos indicadores de estado, orden y datos visibles de la portada.
- **RF-11:** EL SISTEMA DEBE paginar cada subsección de `/eventos` cuando supere 20 actividades.
- **RF-12:** EL SISTEMA NO DEBE modificar `/atencion-y-servicios/citas` ni el detalle de evento.
- **RF-13:** EL SISTEMA DEBE conservar la accesibilidad por teclado y lector de pantalla de la portada y la nueva página.

### Disparados por Eventos (Event-driven)

- **RF-14:** CUANDO el usuario activa el enlace “Ver todas”, EL SISTEMA DEBE navegar a `/eventos`.
- **RF-15:** CUANDO el usuario navega a `/eventos`, EL SISTEMA DEBE cargar las actividades próximas y pasadas.

### Basados en Estado (State-driven)

- **RF-16:** MIENTRAS existan actividades en una sola subsección, EL SISTEMA DEBE mostrar únicamente esa subsección sin mensaje vacío para la otra.
- **RF-17:** MIENTRAS un evento esté iniciado y no finalizado, EL SISTEMA DEBE mantenerlo en “Próximas” con la etiqueta “En curso”.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-18:** SI no existen actividades próximas ni pasadas, ENTONCES EL SISTEMA DEBE mostrar el mensaje “No hay actividades registradas”.
- **RF-19:** SI falla la consulta de una subsección, ENTONCES EL SISTEMA DEBE conservar la otra subsección disponible.
- **RF-20:** SI fallan las consultas de actividades, ENTONCES EL SISTEMA DEBE mostrar “No hay actividades registradas” sin afectar el resto de la portada.

### Funciones Opcionales / Condicionales

- **RF-21:** DONDE existan más de 20 actividades en una subsección de `/eventos`, EL SISTEMA DEBE mostrar controles de página anterior y siguiente.

## 6. Criterios de Aceptación

- [x] La portada muestra “Próximas” y “Actividades pasadas” en “Calendario de actividades”.
- [x] “Próximas” muestra hasta 4 eventos futuros y en curso, ordenados ascendentemente.
- [x] “Actividades pasadas” muestra todas las actividades finalizadas, ordenadas de la más reciente a la más antigua.
- [x] Los eventos en curso muestran la etiqueta “En curso”.
- [x] Las actividades pasadas muestran la etiqueta “Finalizada”.
- [x] Si solo hay actividades en una subsección, únicamente se muestra esa subsección.
- [x] Si no hay actividades, se muestra “No hay actividades registradas”.
- [x] El enlace “Ver todas” navega a `/eventos`.
- [x] `/eventos` lista próximas y pasadas con los mismos indicadores y paginación desde 20 elementos por subsección.
- [x] `/atencion-y-servicios/citas` y el detalle de evento no cambian.
- [x] `/eventos` se incluye en el sitemap y cumple accesibilidad básica.
- [x] Pasan lint, typecheck y pruebas de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario: dos subsecciones, todas las actividades pasadas, eventos en curso en “Próximas” con etiqueta, estado vacío genérico, alcance solo en la sección de portada más la página de “Ver todas”, etiqueta “Finalizada” y enlace “Ver todas”.
