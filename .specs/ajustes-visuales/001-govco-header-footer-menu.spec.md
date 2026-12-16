# Spec: 001-Ajustes GOV.CO, footer y menú hover

## 1. Contexto y Objetivo
El portal incorpora ajustes visuales y de navegación para la barra superior y la franja GOV.CO del footer y para el menú principal de escritorio. Por decisión temporal del equipo, la barra superior GOV.CO y la franja GOV.CO del footer deben ocultarse en la interfaz mientras se evalúa si se mantienen; su implementación se conserva comentada para permitir una reactivación posterior. El menú principal de escritorio mantiene la apertura de submenús con hover, clic y teclado sin afectar el comportamiento móvil.

## 2. Historias de Usuario & Fuera de Alcance
- **Historia Principal:** Como visitante quiero navegar el portal sin las franjas GOV.CO mientras el equipo evalúa su permanencia, manteniendo un menú principal que responda al mouse y al teclado.
- **Historia Secundaria:** Como equipo de desarrollo quiero conservar comentado el código de las franjas GOV.CO para poder reactivarlas sin rehacer el trabajo.
- **Fuera de Alcance (Out of Scope):**
  - Eliminar definitivamente los componentes, estilos o activos GOV.CO.
  - Eliminar o modificar el enlace GOV.CO de la sección Enlaces del footer.
  - Cambiar el logotipo, los textos o la disposición del header principal de CPGMAE.
  - Cambiar el contenido, enlaces, contacto o estructura general del footer fuera de la franja GOV.CO.
  - Cambiar los datos de menú, el panel administrativo o la API.
  - Rediseñar el menú móvil o convertirlo en acordeón.
  - Cambiar el logotipo de Marca Colombia.
  - Agregar temas, tokens o colores nuevos.
  - Modificar los archivos originales del logotipo GOV.CO.

## 3. Especificación de UI / UX (Estados de la Interfaz)
- **Matriz de Estados:**
  - **Inicial / Por defecto:** La barra superior GOV.CO no se muestra. La franja GOV.CO del footer, que contiene el logotipo GOV.CO y el copyright, no se muestra. El header principal y el resto del footer conservan su fondo, textos y estructura actuales. El menú de escritorio inicia con submenús ocultos.
  - **Código comentado:** La implementación visual de ambas franjas GOV.CO se conserva comentada en el código fuente, con fondo `#004884`, altura de 32 px en la barra superior y logotipo horizontal transparente, sin efecto visual mientras permanezca comentada.
  - **Hover en menú de escritorio:** Al pasar el puntero sobre un elemento con subopciones se muestra su submenú. El submenú permanece visible mientras el puntero esté sobre el control o el submenú. Al salir de ambos se oculta. Al pasar a otro elemento con subopciones se cierra el anterior y se abre el nuevo.
  - **Teclado:** El control sigue siendo operable con Enter, Espacio, Escape y Tab. Escape cierra el submenú y conserva el foco en el control que lo abrió. El estado expandido se comunica con `aria-expanded`.
  - **Móvil:** El panel móvil conserva su apertura y cierre por toque, sin depender de hover.
  - **Cargando / Sin Datos / Error:** No aplica; no se introducen nuevas cargas, listados ni validaciones de datos.

## 4. Requerimientos de Datos y Validaciones
- **Campos y Reglas:**
  - **Elementos del menú principal:** Se consumen los elementos existentes del menú; no se agregan ni modifican campos.
  - **Configuración del sitio:** Se conservan los ajustes existentes del portal; no se requieren nuevos ajustes.
  - **Enlace GOV.CO:** El enlace de la sección Enlaces del footer se mantiene sin cambios.
  - **Logotipo GOV.CO:** El activo horizontal transparente se conserva disponible para una eventual reactivación.
- **Respuestas Esperadas:**
  - No se requieren nuevas respuestas de API ni cambios en contratos de datos.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL PORTAL NO DEBE mostrar la barra superior GOV.CO en las páginas públicas.
- **RF-02:** EL PORTAL NO DEBE mostrar la franja GOV.CO del footer.
- **RF-03:** EL CÓDIGO DE la barra superior GOV.CO DEBE permanecer comentado en la composición pública para permitir su reactivación.
- **RF-04:** EL CÓDIGO DE la franja GOV.CO del footer DEBE permanecer comentado en el footer para permitir su reactivación.
- **RF-05:** EL RESTO DEL FOOTER DEBE conservarse visible y con su fondo actual.
- **RF-06:** EL MENÚ PRINCIPAL DE ESCRITORIO DEBE conservar la apertura de submenús por hover, clic y teclado.
- **RF-07:** EL MENÚ PRINCIPAL DE ESCRITORIO DEBE mostrar el estado `aria-expanded` correcto en cada control con submenú.

### Disparados por Eventos (Event-driven)
- **RF-08:** CUANDO el puntero ingresa a un elemento del menú principal de escritorio con subopciones, EL SISTEMA DEBE mostrar su submenú.
- **RF-09:** CUANDO el puntero sale de un elemento con subopciones y de su submenú, EL SISTEMA DEBE ocultar ese submenú.
- **RF-10:** CUANDO el puntero ingresa a otro elemento con subopciones, EL SISTEMA DEBE ocultar el submenú anterior y mostrar el nuevo.
- **RF-11:** CUANDO el usuario activa un elemento con subopciones mediante clic, Enter o Espacio, EL SISTEMA DEBE alternar la visibilidad de su submenú.
- **RF-12:** CUANDO el usuario presiona Escape con un submenú abierto, EL SISTEMA DEBE ocultar el submenú y mantener el foco en el control que lo abrió.

### Basados en Estado (State-driven)
- **RF-13:** MIENTRAS el puntero permanezca sobre un elemento con subopciones o sobre su submenú, EL SISTEMA DEBE mantener visible el submenú.
- **RF-14:** MIENTRAS la vista esté en ancho móvil, EL SISTEMA DEBE mantener la apertura por toque del panel móvil sin depender de hover.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-15:** SI el foco sale del elemento que contiene el control y su submenú, ENTONCES EL SISTEMA DEBE ocultar el submenú.
- **RF-16:** SI el dispositivo no emite eventos de puntero de tipo ratón, ENTONCES EL SISTEMA DEBE evitar abrir submenús por hover.

## 6. Criterios de Aceptación
- [ ] La barra superior GOV.CO no se renderiza en las páginas públicas.
- [ ] La franja GOV.CO del footer no se renderiza y no aparece "Portal institucional" en la barra superior.
- [ ] El código de la barra superior y de la franja GOV.CO del footer permanece comentado para reactivación futura.
- [ ] El resto del footer y el header principal permanecen visibles.
- [ ] En escritorio, pasar el puntero sobre un elemento con subopciones muestra el submenú y salir lo oculta.
- [ ] Moverse del control al submenú mantiene el submenú visible.
- [ ] Pasar el puntero a otro elemento con subopciones cierra el submenú anterior.
- [ ] Clic, Enter, Espacio, Escape y Tab siguen funcionando; `aria-expanded` refleja el estado.
- [ ] El menú móvil conserva su comportamiento actual.
- [ ] No hay violaciones de accesibilidad axe en las rutas principales.
- [ ] Lint, typecheck, pruebas unitarias, build y pruebas E2E afectadas pasan.

## 7. Dudas Abiertas / Pendientes
- [ ] [DECISIÓN FUTURA] Confirmar si la barra superior GOV.CO y la franja GOV.CO del footer se mantienen ocultas, se reactivan o se eliminan definitivamente.
