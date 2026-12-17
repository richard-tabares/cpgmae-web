# Por hacer
## Portal Administrativos
- [] Los botones del panel el cual tiene la acción de generar desde el último título el Slag. Vamos a reducirle el texto a Generar Slag. Este va ubicado siempre al lado del campo del Slag como una acción. 
- [] los iconos no deberia desbordarse pueda de la tabla, revisar como podemos organizarlos de tal manera que queden todos en la misma fila

## Seccion transparencia
- [] 

## Portal web
- [] El contenido de las páginas se muestra reducido, como en una columna. Revisar para que el contenido se adecue al ancho por defecto del sitio web.
- [] En la sección Calendario de Actividades, debemos mostrar también las actividades pasadas, no solo las próximas. 
- [] En el menú planes y proyectos hay un submenú que se llama planes de acción. Cuando se listan los planes de acción, éste no debe llevar a otra página si clico en alguno. Si clico en alguno de los planes debe descargar el plan. Simplemente se listan los planes, pero no lleva a ninguna otra página adicional. asi mismo con los demas submenus de este menu
- [] Al intentar radicar una PQRS, genera un error que dice ocurrió un error inesperado y en consola dice lo siguiente: Failed to load resource: the server responded with a status of 500 (Internal Server Error)
- [] En la radicación de pqrs en la sección de Ajunta archivos no sale el icono que diga Cargar archivos Debemos reemplazarlo porque por el que dice Elegí ningún archivo seleccionado, eso no va, debe ir un botón en vez de

# Finalizadas
- [x] El campo Slug del panel administrativo se genera automáticamente mientras se escribe el título, manteniendo la edición manual y el botón `Generar Slug`.
- [x] El botón de generación de slug del panel administrativo dice `Generar Slug` y se ubica siempre al lado del campo `Slug`.
- [x] El panel administrativo ocupa siempre el ancho del navegador con padding lateral fluido, sin límites máximos de contenedor.
- [x] Todas las modales del panel administrativo aparecen centradas y se ajustan al viewport con scroll interno.
- [x] En la sección de Medios, el listado de archivos muestra un icono relacionado con el tipo de archivo (sin miniaturas) y una acción para descargar el archivo original.
- [x] En Usuarios se permite eliminar usuarios no administradores solo con rol admin, con acciones solo de íconos y estilos unificados con el resto del panel.
- [x] En la sección de presupuestos se carga un archivo obligatorio como en Planes y Proyectos, sin gestión de rubros ni tabla pública de rubros.
- [x] La página de proyectos normativos carga correctamente al usar la ruta de API `/admin/norm-comments`.
- [x] Las acciones por elemento en los listados del panel administrativo se muestran solo con íconos, con tooltip nativo y nombre accesible.
- [x] En la sección de documentos, el check de revisión de accesibilidad inicia marcado por defecto al crear un documento y al crear una nueva versión.
- [x] Se unificaron las secciones Configuración y Administración en una sola sección "Configuración" al final del menú lateral del panel administrativo.
- [x] Cuando estoy creando una página nueva o una noticia nueva, debe permitir también apuntar documentos cargados en medios. 