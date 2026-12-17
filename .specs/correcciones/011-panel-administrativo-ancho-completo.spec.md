# Spec: 011 — Panel administrativo a ancho completo

## 1. Contexto y Objetivo

El panel administrativo limita su contenido a un ancho máximo fijo y lo centra, dejando franjas vacías en pantallas grandes. El objetivo es que todas las pantallas del panel ocupen siempre el 100% del ancho disponible del navegador, adaptándose a cualquier tamaño de viewport con padding lateral fluido, sin introducir desplazamiento horizontal ni alterar la funcionalidad existente.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que el panel administrativo use todo el ancho de mi navegador para aprovechar mejor el espacio disponible al gestionar contenido y datos.
- **Historia Secundaria:** Como administrador quiero que el panel se adapte tanto a pantallas pequeñas como muy anchas sin que aparezca desplazamiento horizontal.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en el portal público.
  - Rediseño visual, de tipografía, colores o componentes.
  - Hacer colapsable el menú lateral en escritorio.
  - Aumentar el número de columnas de grids, tarjetas, galerías o listados en pantallas anchas.
  - Cambiar los anchos máximos de las modales.
  - Cambios en contratos de API, base de datos, permisos o reglas de negocio.
  - Cambiar campos, validaciones o flujos internos de los formularios.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El panel ocupa el 100% del ancho del viewport; cabecera, navegación lateral y contenido principal se distribuyen dentro de ese ancho.
  - **Móvil (menor a 1024 px):** El menú lateral permanece colapsado tras el botón de apertura; cabecera y contenido se apilan verticalmente.
  - **Escritorio (1024 px o más):** El menú lateral conserva un ancho fijo de 16rem y el contenido principal ocupa el ancho restante.
  - **Pantallas muy anchas:** El contenido sigue estirándose hasta el ancho del viewport con padding lateral fluido creciente.
  - **Cargando / Éxito / Sin Datos / Error:** Sin cambios respecto al comportamiento actual de cada pantalla.
- **Accesibilidad:** Se conservan landmarks, enlace de salto al contenido principal, foco visible, navegación por teclado y desplazamiento horizontal interno de tablas.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Ancho del panel:** 100% del viewport, sin ancho máximo de contenedor.
  - **Padding lateral fluido:** 1rem en móvil, 1.5rem desde `sm`, 2rem desde `lg` y 2.5rem desde `2xl`.
  - **Sidebar:** 16rem de ancho en `lg` y superiores.
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar todas las pantallas del panel administrativo ocupando el 100% del ancho del viewport.
- **RF-02:** EL SISTEMA DEBE aplicar un padding lateral fluido de 1rem en móvil, 1.5rem desde `sm`, 2rem desde `lg` y 2.5rem desde `2xl`.
- **RF-03:** EL SISTEMA DEBE aplicar el comportamiento de ancho completo a todas las rutas bajo `/gestion`, incluidas las pantallas de seguridad y cambio de contraseña.
- **RF-04:** EL SISTEMA DEBE mantener el menú lateral con ancho fijo de 16rem en escritorio.
- **RF-05:** EL SISTEMA DEBE conservar el menú lateral colapsable por debajo del breakpoint `lg`.
- **RF-06:** EL SISTEMA DEBE mostrar los formularios administrativos ajustados al ancho disponible de su contenedor, sin límites máximos propios.
- **RF-07:** EL SISTEMA DEBE conservar sin cambios los anchos máximos de las modales.
- **RF-08:** EL SISTEMA DEBE conservar las columnas actuales de grids, tarjetas, galerías y listados.
- **RF-09:** EL SISTEMA DEBE conservar el desplazamiento horizontal interno de las tablas.
- **RF-10:** EL SISTEMA NO DEBE introducir desplazamiento horizontal en el documento en ningún tamaño de viewport.

### Disparados por Eventos (Event-driven)

- **RF-11:** CUANDO el usuario abre o cierra el menú lateral en móvil o tablet, EL SISTEMA DEBE mostrar u ocultar la navegación como lo hace actualmente.

### Basados en Estado (State-driven)

- **RF-12:** MIENTRAS el viewport tenga un ancho inferior a `lg`, EL SISTEMA DEBE mantener la cabecera y el contenido apilados verticalmente.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-13:** SI una tabla excede el ancho disponible, ENTONCES EL SISTEMA DEBE mostrar desplazamiento horizontal dentro del contenedor de la tabla sin desbordar la página.

### Funciones Opcionales / Condicionales

- **RF-14:** DONDE exista una pantalla administrativa fuera del layout principal del panel, EL SISTEMA DEBE aplicarle el mismo ancho completo y padding fluido.

## 6. Criterios de Aceptación

- [ ] En viewports de 320, 768, 1024, 1440 y 2560 px, el panel ocupa el 100% del ancho y no presenta desplazamiento horizontal del documento.
- [x] El padding lateral cumple los valores definidos por breakpoint.
- [x] El sidebar mantiene 16rem en escritorio y comportamiento colapsable en móvil/tablet.
- [x] `/gestion/seguridad` y `/gestion/cambiar-contrasena` ocupan el ancho completo con el mismo padding fluido.
- [x] Los formularios administrativos se adaptan al ancho disponible.
- [x] Las modales mantienen sus anchos máximos `sm`, `md` y `lg`.
- [x] Las tablas con contenido ancho mantienen desplazamiento horizontal interno.
- [x] Pasan lint, typecheck y pruebas de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se definió con el usuario el alcance completo de `/gestion`, padding fluido, sidebar fijo en escritorio, sin escalar columnas y modales sin cambios.
