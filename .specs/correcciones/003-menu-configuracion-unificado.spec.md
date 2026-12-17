# Spec: 003 — Sección única de Configuración al final del menú administrativo

## 1. Contexto y Objetivo

El menú lateral del panel administrativo separa las opciones de configuración del sitio y las de administración de usuarios/auditoría en dos secciones distintas y ubicadas en puntos diferentes del menú. Esto obliga al administrador a recorrer el menú para encontrar opciones relacionadas. El objetivo es unificar ambas secciones en una sola llamada "Configuración", ubicada como última sección del menú, sin cambiar rutas ni permisos.

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero encontrar todas las opciones de configuración y administración juntas en una única sección al final del menú para localizarlas más rápidamente.
- **Fuera de Alcance (Out of Scope):**
  - Mover, renombrar o crear rutas del panel administrativo.
  - Modificar permisos, roles o validaciones de acceso.
  - Cambiar el orden de las demás secciones del menú.
  - Rediseñar el componente visual del menú lateral o convertirlo en acordeón.
  - Modificar la navegación pública del sitio web.
  - Cambiar los íconos o etiquetas de los ítems existentes.
  - Cambios en base de datos o API.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Matriz de Estados:**
  - **Inicial / Por defecto:** El menú lateral muestra las secciones Panel, Contenido, Normatividad y contratación, Planeación y proyectos, PQRSD, Cumplimiento y, al final, Configuración con los ítems Menús, Ajustes, Redirecciones, Usuarios, Roles y permisos y Auditoría.
  - **Cargando:** No aplica; el menú es estático y se renderiza en servidor.
  - **Éxito:** Al seleccionar cualquier ítem de Configuración se navega a su ruta actual sin cambios de comportamiento.
  - **Sin Datos (Empty):** Si la sesión no tiene permiso sobre ningún ítem de Configuración, la sección se oculta completa.
  - **Error:** No aplica; no hay operaciones de red en el menú.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Sección del menú:** etiqueta visible "Configuración".
  - **Ítems de la sección:** cada ítem conserva su etiqueta, ícono, ruta y permiso actuales.
    - Menús: ruta `/gestion/configuracion/menus`, permiso `menus:read`.
    - Ajustes: ruta `/gestion/configuracion/ajustes`, permiso `settings:read`.
    - Redirecciones: ruta `/gestion/configuracion/redirecciones`, permiso `redirects:read`.
    - Usuarios: ruta `/gestion/usuarios`, permiso `users:read`.
    - Roles y permisos: ruta `/gestion/roles`, permiso `roles:read`.
    - Auditoría: ruta `/gestion/auditoria`, permiso `audit:read`.
- **Respuestas Esperadas:** No se requieren nuevos datos ni respuestas de API.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE mostrar en el menú lateral del panel administrativo una única sección etiquetada "Configuración".
- **RF-02:** EL SISTEMA DEBE ubicar la sección "Configuración" como la última sección del menú lateral, después de "Cumplimiento".
- **RF-03:** EL SISTEMA DEBE agrupar en la sección "Configuración" los ítems Menús, Ajustes, Redirecciones, Usuarios, Roles y permisos y Auditoría, en ese orden.
- **RF-04:** EL SISTEMA DEBE conservar la ruta, etiqueta, ícono y permiso actuales de cada ítem.
- **RF-05:** EL SISTEMA NO DEBE mostrar una sección separada etiquetada "Administración".
- **RF-06:** EL SISTEMA DEBE mantener el resaltado del ítem activo según la ruta actual del panel.

### Basados en Estado (State-driven)
- **RF-07:** MIENTRAS la sesión no tenga permiso sobre ningún ítem de "Configuración", EL SISTEMA DEBE ocultar la sección completa.
- **RF-08:** MIENTRAS la sesión tenga permiso sobre algunos ítems de "Configuración", EL SISTEMA DEBE mostrar solo aquellos ítems permitidos.

### Funciones Opcionales / Condicionales
- **RF-09:** DONDE una sesión solo tenga permisos de usuarios, roles o auditoría, EL SISTEMA DEBE mostrar la sección "Configuración" únicamente con esos ítems.

## 6. Criterios de Aceptación

- [ ] Existe una sola sección "Configuración" en el menú lateral.
- [ ] No existe una sección "Administración" en el menú lateral.
- [ ] "Configuración" es la última sección del menú, después de "Cumplimiento".
- [ ] La sección contiene exactamente los ítems Menús, Ajustes, Redirecciones, Usuarios, Roles y permisos y Auditoría, en ese orden.
- [ ] Cada ítem navega a la misma ruta que antes y exige el mismo permiso.
- [ ] El filtrado por permisos oculta ítems no permitidos y oculta la sección si queda vacía.
- [ ] Las rutas existentes del panel siguen funcionando sin errores.

## 7. Dudas Abiertas / Pendientes

- [ ] [NECESITA ACLARACIÓN] Confirmar si el orden interno deseado es Menús, Ajustes, Redirecciones, Usuarios, Roles y permisos, Auditoría, o si los ítems de administración deben ir primero.
