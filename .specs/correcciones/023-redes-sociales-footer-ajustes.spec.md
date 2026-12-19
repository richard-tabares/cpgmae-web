# Spec: 023 — Redes sociales en el footer y ajustes individuales

## 1. Contexto y Objetivo

Actualmente las redes sociales se configuran como una lista libre de URLs en un solo campo y se muestran en la columna derecha del footer. Se requiere gestionar únicamente Facebook, Instagram, LinkedIn, YouTube y X, con un campo independiente por red en Ajustes, y mostrar en el footer solo las redes configuradas, con su icono y nombre, en una columna independiente llamada "Redes".

## 2. Historias de Usuario & Fuera de Alcance

- **Historia Principal:** Como administrador quiero ingresar la URL de cada red social en un campo separado para configurar únicamente las redes oficiales activas.
- **Historia de Visitante:** Como visitante quiero ver en el footer únicamente las redes sociales configuradas, con su icono y nombre, para identificar y acceder a cada una.
- **Fuera de Alcance (Out of Scope):**
  - Redes sociales distintas de Facebook, Instagram, LinkedIn, YouTube y X.
  - Más de una URL por red social.
  - Migrar las URLs almacenadas antes de este cambio.
  - Mostrar redes sociales en la cabecera u otras secciones del portal.
  - Cambiar nombres, iconos, orden o comportamiento de enlaces de otras secciones.
  - Validar que la cuenta o URL exista o esté disponible.
  - Crear nuevas rutas, permisos o roles administrativos.

## 3. Especificación de UI / UX (Estados de la Interfaz)

- **Comportamiento visual:**
  - En el footer, las redes se ubican en una columna independiente llamada "Redes".
  - Las redes se muestran una debajo de la otra.
  - Cada red muestra su icono a la izquierda y su nombre visible a la derecha.
  - El orden es Facebook, Instagram, LinkedIn, YouTube y X.
  - Cada enlace se abre en una nueva pestaña.
  - Si una red no tiene URL, no se muestra.
  - En Ajustes, la sección "Redes sociales" contiene cinco campos independientes en el orden indicado.
- **Matriz de Estados:**
  - **Inicial / Por defecto:** Ajustes muestra los cinco campos con sus valores guardados o vacíos. El footer muestra solo las redes configuradas.
  - **Cargando:** El botón de guardado queda deshabilitado e indica que está guardando.
  - **Éxito:** Se guardan los cambios, se muestra confirmación y el footer refleja las URLs configuradas.
  - **Sin Datos (Empty):** Los campos vacíos son válidos. Si ninguna red tiene URL, el footer no muestra la lista de redes.
  - **Error:** Una URL inválida muestra un mensaje de validación y no guarda cambios. Un error del servidor muestra un mensaje y conserva lo ingresado.

## 4. Requerimientos de Datos y Validaciones

- **Campos y Reglas:**
  - **Facebook:** Opcional. Si tiene valor, debe ser una URL HTTP o HTTPS.
  - **Instagram:** Opcional. Si tiene valor, debe ser una URL HTTP o HTTPS.
  - **LinkedIn:** Opcional. Si tiene valor, debe ser una URL HTTP o HTTPS.
  - **YouTube:** Opcional. Si tiene valor, debe ser una URL HTTP o HTTPS.
  - **X:** Opcional. Si tiene valor, debe ser una URL HTTP o HTTPS.
  - Una URL vacía significa que la red no está configurada.
  - Una URL compuesta solo por espacios se considera vacía.
- **Respuestas Esperadas:** El sistema conserva cinco URLs identificadas por red y entrega al portal web únicamente las que tienen valor.

## 5. Requisitos Funcionales y Casos Borde (Sintaxis EARS)

### Reglas Ubicuas (Siempre activas)
- **RF-01:** EL SISTEMA DEBE soportar únicamente las redes Facebook, Instagram, LinkedIn, YouTube y X.
- **RF-02:** EL SISTEMA DEBE mostrar en Ajustes cinco campos independientes en el orden Facebook, Instagram, LinkedIn, YouTube y X.
- **RF-03:** EL SISTEMA DEBE permitir guardar cada red social con una URL HTTP o HTTPS o con el campo vacío.
- **RF-04:** EL SISTEMA DEBE ubicar las redes sociales en una columna independiente del footer llamada "Redes".
- **RF-05:** EL SISTEMA DEBE mostrar cada red configurada con su icono a la izquierda y su nombre visible, una debajo de la otra y respetando el orden definido.
- **RF-06:** EL SISTEMA DEBE mostrar únicamente las redes sociales que tengan una URL configurada.
- **RF-07:** EL SISTEMA DEBE omitir la lista de redes sociales del footer cuando ninguna red tenga URL configurada.
- **RF-08:** EL SISTEMA DEBE abrir cada enlace de red social en una nueva pestaña sin exponer la ventana de origen.
- **RF-09:** EL SISTEMA DEBE presentar cada enlace con el nombre de la red como texto visible y nombre accesible.

### Disparados por Eventos (Event-driven)
- **RF-10:** CUANDO el administrador guarda una o más URLs válidas, EL SISTEMA DEBE persistir los cambios y reflejarlos en el footer.
- **RF-11:** CUANDO el administrador guarda una URL inválida, EL SISTEMA DEBE mostrar un mensaje de validación y no guardar cambios.

### Basados en Estado (State-driven)
- **RF-12:** MIENTRAS se están guardando los cambios, EL SISTEMA DEBE deshabilitar el envío e indicar el estado de carga.

### Respuestas a Errores y Excepciones (Unwanted behavior)
- **RF-13:** SI ocurre un error del servidor al guardar, ENTONCES EL SISTEMA DEBE mostrar un mensaje de error y conservar los valores ingresados.
- **RF-14:** SI la configuración previa no tiene valores separados por red, ENTONCES EL SISTEMA DEBE tratar los cinco campos como vacíos.

### Funciones Opcionales / Condicionales
- **RF-15:** DONDE una URL contenga solo espacios, EL SISTEMA DEBE tratarla como no configurada.

## 6. Criterios de Aceptación

- [ ] Ajustes muestra exactamente cinco campos independientes: Facebook, Instagram, LinkedIn, YouTube y X.
- [ ] Cada campo acepta una URL HTTP/HTTPS o vacío y rechaza URLs inválidas.
- [ ] Guardar cambios persiste las cinco URLs y se conservan al recargar Ajustes.
- [ ] El footer muestra las redes configuradas en una columna independiente llamada "Redes".
- [ ] Cada red del footer muestra su icono a la izquierda y su nombre visible.
- [ ] Las redes sin URL no aparecen en el footer.
- [ ] Si ninguna red tiene URL, el footer no muestra la lista de redes.
- [ ] Los enlaces son accesibles por teclado, tienen nombre accesible y abren en nueva pestaña.

## 7. Dudas Abiertas / Pendientes

Sin dudas pendientes.
