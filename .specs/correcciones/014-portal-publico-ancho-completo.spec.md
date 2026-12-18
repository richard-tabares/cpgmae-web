# Spec: 014 — Portal público a ancho completo

## 1. Contexto y Objetivo

Varias páginas del portal público limitan su contenedor raíz a una columna de lectura reducida, dejando espacio sin usar en pantallas de escritorio. El objetivo es que todo el contenido público use el ancho máximo por defecto del sitio, alineado con cabecera, footer y contenedor principal, sin rediseñar listados ni formularios y sin introducir desplazamiento horizontal.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como ciudadano quiero que el contenido de las páginas públicas aproveche el ancho por defecto del sitio para leer y usar la información sin quedar reducido a una columna estrecha.
- **Historia Secundaria:** Como ciudadano quiero que el contenido mantenga la alineación del sitio y se adapte correctamente en cualquier tamaño de pantalla.
- **Fuera de Alcance (Out of Scope):**
  - Cambios en panel administrativo y autenticación.
  - Cambios en cabecera, footer, navegación, tema o identidad visual.
  - Rediseño de componentes, tipografía o colores.
  - Reorganizar listados, tarjetas o formularios en más columnas.
  - Cambios en contenido, flujos, contratos de API, base de datos o permisos.
  - Ampliar el contenido más allá del ancho máximo por defecto del sitio.
  - Cambiar estados de carga, éxito o error más allá del ancho de sus textos.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El contenido de todas las páginas públicas ocupa el ancho máximo por defecto del sitio y se alinea al borde izquierdo del contenedor.
  - **Móvil:** El contenido conserva el padding lateral actual y se apila verticalmente como hasta ahora.
  - **Escritorio:** El contenido se estira hasta el ancho máximo por defecto del sitio, igual que cabecera y footer.
  - **Cargando:** Sin cambios funcionales; el contenido mantiene el nuevo ancho cuando carga.
  - **Éxito:** Sin cambios funcionales; los mensajes de confirmación se muestran al ancho disponible.
  - **Sin Datos:** El estado vacío ocupa el ancho disponible y su texto descriptivo no queda limitado a una columna estrecha.
  - **Error:** El estado de error ocupa el ancho disponible y su texto descriptivo no queda limitado a una columna estrecha.
- **Accesibilidad:** Se conservan landmarks, enlace de salto al contenido principal, foco visible, navegación por teclado y jerarquía de encabezados.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Ancho máximo del contenido público:** 80rem, equivalente al ancho por defecto actual de cabecera, footer y contenedor principal.
  - **Alineación:** Borde izquierdo del contenedor del sitio, sin centrar columnas reducidas.
  - **Padding lateral:** Se conserva el padding actual del contenedor público en todos los breakpoints.
  - **Textos de lectura:** Los párrafos de detalle, texto enriquecido, descripciones de encabezado, hero y estados vacíos/error se muestran al ancho disponible del contenedor público.
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)

- **RF-01:** EL SISTEMA DEBE mostrar el contenido de todas las páginas públicas dentro del ancho máximo por defecto del sitio de 80rem.
- **RF-02:** EL SISTEMA DEBE alinear el contenido de las páginas públicas al borde izquierdo del contenedor del sitio.
- **RF-03:** EL SISTEMA DEBE conservar el padding lateral actual del contenedor público en todos los breakpoints.
- **RF-04:** EL SISTEMA DEBE mostrar los cuerpos de texto enriquecido y párrafos de detalle público al ancho disponible del contenedor.
- **RF-05:** EL SISTEMA DEBE mostrar listados, tarjetas, imágenes, adjuntos y formularios al ancho disponible conservando su estructura actual de columnas y apilado.
- **RF-06:** EL SISTEMA DEBE mostrar las descripciones de encabezados, hero, estados vacíos y estados de error del portal público sin límite de lectura reducido.
- **RF-07:** EL SISTEMA DEBE aplicar el ajuste a todas las rutas públicas, incluidas portada, secciones institucionales, listados, detalles, búsqueda, PQRSD, 404 y errores.
- **RF-08:** EL SISTEMA DEBE conservar sin cambios funcionales la cabecera, el footer, la navegación, el tema y los componentes existentes.
- **RF-09:** EL SISTEMA NO DEBE introducir desplazamiento horizontal en el documento en ningún tamaño de viewport.
- **RF-10:** EL SISTEMA DEBE conservar la jerarquía de encabezados, los landmarks y las características de accesibilidad existentes.

### Disparados por Eventos (Event-driven)

- **RF-11:** CUANDO el usuario navega a cualquier ruta pública, EL SISTEMA DEBE renderizar su contenido dentro del ancho disponible del contenedor del sitio.
- **RF-12:** CUANDO el usuario visualiza una página pública de detalle con texto largo, EL SISTEMA DEBE mostrar el texto al ancho disponible del contenedor.

### Basados en Estado (State-driven)

- **RF-13:** MIENTRAS el viewport sea menor al breakpoint de escritorio, EL SISTEMA DEBE apilar el contenido verticalmente conservando el flujo actual.

### Respuestas a Errores y Excepciones (Unwanted behavior)

- **RF-14:** SI un elemento excede el ancho disponible, ENTONCES EL SISTEMA DEBE adaptarlo o permitir su envoltura sin desbordar el documento.
- **RF-15:** SI una página pública no tiene datos, ENTONCES EL SISTEMA DEBE mostrar su estado vacío ocupando el ancho disponible sin desbordar el documento.
- **RF-16:** SI ocurre un error en una página pública, ENTONCES EL SISTEMA DEBE mostrar el estado de error dentro del ancho disponible sin desbordar el documento.

### Funciones Opcionales / Condicionales

- **RF-17:** DONDE una página pública use componentes compartidos de estado vacío, error o texto enriquecido, EL SISTEMA DEBE aplicar el comportamiento de ancho disponible en el contexto público.

## 6. Criterios de Aceptación

- [x] En viewports de 320, 768, 1024, 1440 y 2560 px, el contenido público ocupa el ancho disponible hasta 80rem, alineado a la izquierda del contenedor.
- [x] Las páginas que antes mostraban una columna reducida usan el ancho completo del contenedor del sitio.
- [x] El cuerpo de texto enriquecido, las descripciones y los estados vacíos/error del portal público no conservan el límite de lectura reducido.
- [x] Los listados, tarjetas y formularios mantienen sus columnas y estructura actual; solo se amplían.
- [x] Se cubren portada, rutas institucionales, listados, detalles, búsqueda, PQRSD y consulta, 404 y páginas de error.
- [x] No aparece desplazamiento horizontal del documento en ningún viewport.
- [x] Cabecera, footer y `<main>` conservan la misma alineación y ancho máximo.
- [x] Pasan lint, typecheck y pruebas de la aplicación web.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Alcance, ancho objetivo, comportamiento de textos largos, alineación y tratamiento de listados/formularios fueron definidos con el usuario.
