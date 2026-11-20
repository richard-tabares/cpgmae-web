# Inventario legacy CPGMAE — T0.2

Fecha de corte: 2026-11-17.
Generado: 2026-11-18.
Fuente funcional: `Sitio Web.md` versión 1.1.
Spec: `.specs/fase-0/T0.2-inventario-legacy.spec.md`.

## 1. Fuentes

- Dump WordPress `web-legacy/bd/bd-web-legacy.sql` (45643451 bytes, SHA-256 `eb4b01d82a731588fcb99b700b6a6febe3c1047a59c30423c54d6044ccc25d3c`), base `johnnata_wpcentr`, generado el 17-11-2026 a las 22:54:09.
- Sitio en producción `https://www.centroprovincialnordeste.com.co`: REST API, `wp-sitemap.xml` y HTML público.
- Archivos legacy: `wp-content/uploads`, `Docs`, `normas/Normatividad` y `secop`.
- No se modificó `web-legacy` ni el sitio en producción.

## 2. Metodología

1. Parseo del dump con un lector que respeta cadenas escapadas y comentarios.
2. Extracción REST de noticias, páginas, medios, categorías y etiquetas.
3. Lectura del sitemap y crawl HTML de las URLs publicadas.
4. Inventario de archivos con SHA-256, tamaño, MIME y análisis PDF con `pdfinfo`/`pdftotext`.
5. Clasificación preliminar por sección de Transparencia con reglas y confianza.
6. Verificación HTTP de URLs internas y enlaces externos.
7. Conciliación de conteos y generación de CSV/JSON.

## 3. Archivos

- `paginas.csv`: 100 páginas.
- `noticias.csv`: 93 noticias.
- `medios.csv`: 767 medios.
- `documentos.csv`: 457 documentos.
- `normas.csv`: 88 normas con metadatos inferidos.
- `convenios.csv`: 33 convenios.
- `galerias.csv`: 42 galerías.
- `taxonomias.csv`: 36 categorías y etiquetas.
- `menus.csv`: 72 ítems de menú.
- `urls.csv`: 801 URLs públicas.
- `enlaces-externos.csv`: 42 enlaces.
- `duplicados.csv`: 19 duplicados en 19 grupos.
- `conciliacion.csv`: diferencias entre fuentes.
- `resumen.json`: conteos, limitaciones y hashes de salida.

## 4. Hallazgos principales

- WordPress contiene 2.874 filas en `wp_posts`: 1.642 revisiones, 100 páginas, 93 noticias, 938 attachments y 72 ítems de menú.
- 41 attachments originales no existen en la copia legacy ni en producción: 22 imágenes del portafolio y 19 documentos (18 PDF y 1 XLSX), entre otros. Se registran como `no evaluable`.
- `normas/buscar.php` devuelve HTTP 500 y la base `bd_cpgmae` no está en el dump. Los metadatos de las 88 normas son inferidos y requieren validación.
- 44 URLs internas están rotas: 41 archivos faltantes, `/events`, `/pqrs/index.php` y una ruta de flipbook.
- 9 enlaces externos están rotos y 11 no son verificables. Se detectaron dominios sospechosos o spam en el contenido (`americaroids.com`, `filmkovasi.net`, `hdfilmcehennemi2.pw`, `yabancidizi.vip`, `fullizlet.com`, `silvergoldpricetoday.com`), lo que sugiere contenido inyectado.
- El sitemap de páginas incluye la portada; REST y la base reportan 99 páginas publicadas más 1 borrador. La diferencia se documenta en `conciliacion.csv`.
- Solo 4 de 17 categorías y 8 de 19 etiquetas aparecen en el sitemap por no tener contenido asociado.
- 19 grupos de archivos duplicados por checksum; no se eliminó ningún registro.

## 5. Limitaciones

- Metadatos de normas inferidos, no leídos de `bd_cpgmae`.
- `normas/buscar.php` no funciona en producción.
- Algunos PDFs son escaneados y requieren OCR para una evaluación completa.
- Los enlaces externos pueden cambiar después de la fecha de corte.
- El inventario incluye borradores y contenido no público como registros, pero no los presenta como URLs públicas.
- Los archivos faltantes se registran con `checksum=no evaluable` y su código HTTP.
- Se excluyeron los archivos generados de fecha, paginación, comentarios y autores, y los enlaces de plantilla del tema/footer.

## 6. Cierre

T0.2 se declara `Hecha` por decisión del usuario del 17/11/2026, sin aprobación formal de la entidad. La validación de metadatos de normas y de secciones de Transparencia de baja confianza se difiere a T6.2.

## 7. Validación

`validacion.json` registra **0 errores y 0 advertencias**. Se validaron columnas obligatorias, enums, fechas ISO, checksums SHA-256, códigos HTTP, IDs de duplicados, coherencia con `resumen.json` y ausencia de datos personales no institucionales.

## 8. Reproducibilidad

Los scripts de extracción son temporales (`/tmp/opencode/t0.2/`) y no forman parte del repositorio. El método, las fuentes, los conteos y los hashes quedan documentados aquí y en `resumen.json`.
