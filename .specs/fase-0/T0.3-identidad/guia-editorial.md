# Guía editorial inicial CPGMAE

**Versión:** 1.0.0
**Fecha:** 2026-11-18
**Ámbito:** portal público y panel administrativo.
**Reglas machine-readable:** `reglas-editoriales.csv`.
**Glosario:** `glosario.csv`.

## 1. Propósito y principios

Esta guía fija las convenciones para redactar, revisar y publicar contenido en el portal de CPGMAE. Busca que la información sea clara, accesible, consistente y verificable.

Principios:

- Lenguaje claro y directo.
- Trato formal impersonal.
- Información fechada y con fuente.
- Accesibilidad desde la redacción.
- Respeto por la ciudadanía y por la diversidad.
- Ningún dato personal innecesario.

Esta versión **no fija umbrales numéricos** de longitud para títulos, descripciones o textos alternativos. Esos límites se definirán con la entidad en una revisión posterior. Las reglas son cualitativas y se acompañan de ejemplos.

## 2. Voz y tono

- Use voz activa y frases directas.
- Explique las siglas en la primera mención.
- Evite lenguaje publicitario, signos de admiración, promesas y superlativos.
- No use primera persona ni “nosotros” para referirse a la entidad.
- No use lenguaje técnico sin explicación.
- No use mayúsculas sostenidas para enfatizar.
- No use humor, ironía ni frases ambiguas en información oficial.

| Correcto | Incorrecto |
| :--- | :--- |
| La Corporación publica el informe de gestión en Transparencia. | Se procede a la publicación del informe por parte de la Corporación. |
| Conozca los servicios de la Corporación. | ¡Descubra todo lo que tenemos para usted! |

## 3. Tratamiento institucional

- Use “la Corporación” o “CPGMAE” para referirse a la entidad.
- Use “la ciudadanía”, “las personas”, “las comunidades” o “los grupos de interés”.
- En formularios, use “usted” e instrucciones directas.
- Use cargos y dependencias oficiales.
- No use “nuestra entidad”, “nuestros usuarios” ni “nuestro portal”.
- No personalice la información con nombres de funcionarios salvo que sea necesario y autorizado.

| Correcto | Incorrecto |
| :--- | :--- |
| La Corporación atiende a la ciudadanía en la sede principal. | Nosotros atendemos a nuestra gente. |
| Ingrese su número de documento. | Ingresa tu documento. |
| La Subdirección Administrativa publicó el informe. | Nuestro equipo publicó el informe. |

### Lenguaje inclusivo

- Use “ciudadanía” y “personas” como colectivos.
- Cuando sea necesario, use “ciudadanas y ciudadanos”.
- Evite generalizaciones sobre género, edad, etnia, discapacidad o procedencia.
- No use lenguaje que ridiculice o excluya.
- Use el nombre o la denominación que las comunidades declaren para sí mismas.

## 4. Mayúsculas

- Use mayúscula inicial y minúsculas en títulos, encabezados y botones (sentence case).
- Mantenga mayúsculas en nombres propios, siglas y denominaciones oficiales.
- Escriba los meses y los días de la semana en minúscula.
- No use mayúsculas sostenidas para párrafos ni para enfatizar.
- No use mayúsculas en los cargos salvo que sea parte del nombre oficial.

| Correcto | Incorrecto |
| :--- | :--- |
| Informes de gestión y rendición de cuentas | INFORMES DE GESTIÓN Y RENDICIÓN DE CUENTAS |
| El 17 de noviembre de 2026, la Corporación publicó el informe. | El 17 de Noviembre de 2026, La Corporación publicó el Informe. |

## 5. Fechas

- En contenido, use el formato largo: “17 de noviembre de 2026”.
- En metadatos, use ISO 8601: `2026-11-17`.
- La zona horaria de presentación es Colombia.
- Use “Del 1 al 15 de diciembre de 2026” para rangos.
- No use fechas numéricas ambiguas como `17/11/26`.
- No invente fechas. Si no se conoce, escriba “fecha desconocida” y regístrelo.

| Correcto | Incorrecto |
| :--- | :--- |
| 17 de noviembre de 2026 | 17/11/26 |
| 2026-11-17 | Noviembre 17 del 26 |

## 6. Números y cifras

- Use punto para miles y coma para decimales: `1.234.567,89`.
- Escriba la moneda con código y espacio: `COP $ 1.234.567`.
- Use el signo `%` con espacio: `12,5 %`.
- Use unidades con espacio: `10 kg`, `5 km`.
- Escriba los números del uno al nueve con palabras en texto corrido cuando sea natural; use cifras para datos, tablas y medidas.
- No mezcle formatos en un mismo documento.

| Correcto | Incorrecto |
| :--- | :--- |
| 1.234.567,89 | 1,234,567.89 |
| COP $ 1.234.567; 12,5 % | $1,234,567; 12.5% |

## 7. Títulos y longitudes

Esta versión no fija límites numéricos. Aplique estas reglas:

- Escriba títulos descriptivos, únicos y con la información clave al inicio.
- Evite títulos genéricos como “Más información”, “Novedades” o “Documento”.
- No use mayúsculas sostenidas ni signos de admiración.
- Use subtítulos para dividir contenidos extensos.
- Mantenga un solo `h1` por página y una jerarquía sin saltos.
- Asegúrese de que el título se entienda a 320 px y con zoom al 200 %.
- No use títulos que prometan más de lo que contiene la página.

| Correcto | Incorrecto |
| :--- | :--- |
| Convocatoria para la feria minera 2026 | Más información |
| Requisitos de la convocatoria | ¡IMPORTANTE!!! |

## 8. Metadatos de documentos

Todo documento público debe registrar, como mínimo:

| Campo | Regla |
| :--- | :--- |
| Título | Descriptivo y sin abreviaturas innecesarias. |
| Tipo | PDF, DOCX, XLSX, PPTX u otro formato identificable. |
| Fecha de publicación | ISO 8601 en metadatos; formato largo en contenido. |
| Versión | Número o identificador de versión. |
| Dependencia | Área responsable del documento. |
| Sección de Transparencia | Sección canónica 1–10 o “no aplica”. |
| Resumen | Descripción breve del contenido. |
| Accesibilidad | Texto extraíble, escaneado o no evaluable. |
| Fuente | Origen o enlace oficial cuando aplique. |

Ejemplo correcto:

> Informe de gestión 2025; PDF; 2026-01-30; versión 1.0; Subdirección Administrativa; sección 4; documento etiquetado con texto extraíble.

Ejemplo incorrecto:

> Documento final.

## 9. Texto alternativo

- Describa la función o el contenido de la imagen.
- No empiece con “imagen de”, “foto de” o “gráfico de” si el contexto ya lo indica.
- Para gráficos, incluya la conclusión principal y remita a la tabla de datos si existe.
- Para imágenes decorativas, use `alt=""`.
- No repita el texto que ya está junto a la imagen.
- No incluya datos personales innecesarios en el texto alternativo.

| Correcto | Incorrecto |
| :--- | :--- |
| Gráfico de ejecución presupuestal 2025 por trimestre. | Imagen. |
| `alt=""` para una franja decorativa. | “Logo decorativo” en una imagen decorativa. |

## 10. Nombres de archivo

- Use minúsculas, kebab-case, sin tildes ni espacios.
- Use solo letras, números y guiones.
- Incluya la fecha ISO cuando el archivo tenga una fecha relevante.
- Use un nombre que describa el contenido.
- No use “final”, “final2”, “copia” ni versiones ambiguas.
- No incluya datos personales, números de documento ni información sensible.
- Mantenga la extensión correcta.

| Correcto | Incorrecto |
| :--- | :--- |
| `informe-gestion-2025-2026-01-30.pdf` | `Informe Gestión 2025 FINAL.pdf` |
| `resolucion-2026-045.pdf` | `documento-final-final-2.pdf` |

## 11. Enlaces

- Use texto descriptivo: “Consulte el Plan Anual de Adquisiciones”.
- No use “clic aquí”, “ver más” ni URLs desnudas como texto.
- Indique el destino cuando sea externo.
- Advierta cuando el enlace abra una nueva pestaña o descargue un archivo.
- No use enlaces de acortadores.
- Verifique el enlace antes de publicar.
- use enlaces a fuentes oficiales cuando existan.

| Correcto | Incorrecto |
| :--- | :--- |
| Consulte el SECOP II (se abre en una nueva pestaña) | Ver más |
| Descargue el informe en PDF (PDF, 2 MB) | Haga clic aquí |

## 12. Glosario

Use el glosario institucional `glosario.csv`. Reglas:

- Use la sigla en mayúscula.
- Desarrolle la sigla en la primera mención.
- No invente equivalencias.
- Mantenga la misma denominación en todo el portal.
- Si un término no está en el glosario, proponga su inclusión antes de publicarlo.

Términos iniciales: CPGMAE, MIPG, PQRSD, SECOP, SUIT, SUIN-Juriscol, TRD, PAA, PETIC, GOV.CO, datos abiertos, transparencia y rendición de cuentas.

## 13. Revisión antes de publicar

- [ ] El texto usa trato formal impersonal.
- [ ] Las siglas están desarrolladas en la primera mención.
- [ ] Las fechas siguen el formato de la guía.
- [ ] Los números y las cifras son consistentes.
- [ ] El título es descriptivo y no usa mayúsculas sostenidas.
- [ ] El documento tiene metadatos completos.
- [ ] Las imágenes tienen texto alternativo adecuado.
- [ ] Los nombres de archivo siguen kebab-case.
- [ ] Los enlaces son descriptivos y funcionan.
- [ ] El contenido no incluye datos personales innecesarios.
- [ ] El texto se entiende con lector de pantalla y a 200 % de zoom.

## 14. Relación con la accesibilidad

La guía editorial complementa WCAG 2.1 AA. No reemplaza las pruebas con teclado, lector de pantalla, zoom ni las validaciones automáticas de T1.5 y T7.1.
