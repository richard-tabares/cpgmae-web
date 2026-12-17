# Spec: 010 — Modales centradas en el panel administrativo

## 1. Contexto y Objetivo

Los diálogos modales del panel administrativo aparecen desplazados hacia la esquina superior izquierda en lugar de centrarse en el viewport. Esto afecta todos los usos del componente compartido de diálogo: confirmaciones, edición, selectores de medios y documentos, permisos y formularios administrativos. El objetivo es que toda modal del panel aparezca centrada horizontal y verticalmente, permanezca completamente visible en cualquier tamaño de pantalla y haga scroll interno cuando su contenido excede el alto disponible.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero que toda modal del panel aparezca centrada en la pantalla para operarla de forma cómoda y predecible.
- **Historia Secundaria:** Como administrador quiero que las modales con contenido largo o en pantallas pequeñas se ajusten al viewport con scroll interno sin ocultar la cabecera ni los botones de acción.
- **Fuera de Alcance (Out of Scope):**
  - Popovers, tooltips, toasts y menús desplegables.
  - Cambiar textos, campos, validaciones, permisos o flujos internos de cada modal.
  - Cambiar contratos de API, base de datos o reglas de negocio.
  - Rediseñar visualmente las modales o incorporar librerías externas de componentes.
  - Agregar animaciones de apertura o cierre.
  - Implementar cierre al hacer clic en el backdrop.
  - Cambiar los tamaños `sm`, `md` y `lg` existentes.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** La modal se muestra centrada horizontal y verticalmente en el viewport, con ancho `100% - 2rem` limitado por su ancho máximo (`sm`, `md` o `lg`) y alto máximo `100dvh - 2rem`.
  - **Contenido largo:** La cabecera y el pie permanecen visibles; solo el cuerpo de la modal hace scroll vertical.
  - **Pantalla pequeña:** La modal se ajusta al ancho y alto disponibles sin desbordar el viewport.
  - **Cargando / Éxito / Sin Datos / Error:** Sin cambios respecto al comportamiento actual de cada modal.
- **Accesibilidad:** Se conservan el foco modal nativo, el cierre con Escape, el botón Cerrar y las asociaciones `aria-labelledby`/`aria-describedby`.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Centrado:** la modal debe quedar centrada en ambos ejes del viewport.
  - **Tamaños:** `sm` = ancho máximo de 28rem, `md` = 42rem, `lg` = 56rem, conservando los valores actuales.
  - **Ajuste al viewport:** ancho máximo efectivo `100% - 2rem` y alto máximo efectivo `100dvh - 2rem`.
- **Respuestas Esperadas:** Sin cambios en contratos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE mostrar todo diálogo modal del panel administrativo centrado horizontal y verticalmente en el viewport.
- **RF-02:** EL SISTEMA DEBE limitar el ancho efectivo del diálogo a `100% - 2rem` y su alto efectivo a `100dvh - 2rem`.
- **RF-03:** EL SISTEMA DEBE conservar los anchos máximos actuales de los tamaños `sm`, `md` y `lg`.
- **RF-04:** EL SISTEMA DEBE conservar el cierre con Escape, el botón Cerrar, el foco modal y las asociaciones accesibles de título y descripción.
- **RF-05:** EL SISTEMA DEBE conservar sin cambios el contenido, los permisos y el comportamiento de todos los modales existentes.
- **RF-06:** EL SISTEMA NO DEBE depender de márgenes implícitos del navegador para centrar el diálogo.

### Disparados por Eventos (Event-driven)
- **RF-07:** CUANDO el usuario pulsa Escape o el botón Cerrar, EL SISTEMA DEBE cerrar la modal como lo hace actualmente.

### Basados en Estado (State-driven)
- **RF-08:** MIENTRAS el contenido de la modal excede el alto disponible, EL SISTEMA DEBE desplazar solo el cuerpo y mantener la cabecera y el pie visibles.
- **RF-09:** MIENTRAS la modal esté abierta, EL SISTEMA DEBE impedir el desplazamiento del documento de fondo.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-10:** SI el viewport es menor que la modal, ENTONCES EL SISTEMA DEBE ajustarla al viewport disponible sin desbordarlo.

## 6. Criterios de Aceptación

- [x] Todos los diálogos modales del panel aparecen centrados horizontal y verticalmente en escritorio y móvil.
- [x] Los tamaños `sm`, `md` y `lg` conservan sus anchos máximos.
- [x] Las modales con contenido largo mantienen cabecera y pie visibles y desplazan solo el cuerpo.
- [x] El ancho y alto de la modal nunca exceden el viewport menos 2rem.
- [x] Escape, botón Cerrar y asociaciones accesibles funcionan igual que antes.
- [x] Pruebas de `Dialog`, lint y typecheck pasan.

## 7. Dudas Abiertas / Pendientes

- Ninguna. Se revisó el panel completo y todos los modales usan el componente compartido `Dialog`.
