# Identidad visual y convenciones de contenido — T0.3

**Versión:** 2.0.0
**Fecha:** 2026-12-15
**Spec:** `.specs/fase-0/T0.3-identidad-visual.spec.md`
**Plan:** `.specs/fase-0/T0.3-identidad-visual.plan.md`
**Estado:** Aprobada por decisión del usuario; sin acta formal de la entidad.

Este directorio contiene la identidad visual, los tokens y la guía editorial inicial del portal CPGMAE. Es el insumo directo de T1.3 (sistema de diseño accesible) y de los responsables de contenido.

## 1. Artefactos

| Archivo | Contenido |
| :--- | :--- |
| `tokens.json` | Fuente única de tokens en formato DTCG. |
| `tokens.schema.json` | Contrato estructural de `tokens.json`. |
| `tokens.md` | Documentación legible por personas. |
| `paleta.md` | Extracción, paleta, variantes accesibles y reglas de color. |
| `contrastes.csv` | Matriz de pares texto/fondo con ratios WCAG. |
| `tipografia.md` | Familias, licencias, pesos, escala e interlineado. |
| `espaciado.md` | Espaciado, radios, sombras, foco y breakpoints. |
| `guia-editorial.md` | Once temas editoriales con ejemplos. |
| `reglas-editoriales.csv` | Reglas editoriales machine-readable. |
| `glosario.csv` | Glosario institucional inicial. |
| `activos.csv` | Registro de activos oficiales con checksum. |
| `version.json` | Versión, fecha, estado y cambios. |
| `CHANGELOG.md` | Historial de cambios. |
| `validacion.json` | Resultado de la validación automática. |
| `assets/` | Logo CPGMAE, activos GOV.CO y Marca País. |

## 2. Decisiones

- **Paleta:** verde primario derivado del logo, amarillo decorativo, base neutra y azul oficial GOV.CO.
- **Tipografía:** Source Sans 3 para cuerpo/UI y Lato para títulos; cuatro pesos.
- **Tema:** claro por defecto y oscuro opcional por portal desde la versión 2.0.0.
- **Espaciado:** base 4 px.
- **Tratamiento editorial:** formal impersonal; “la Corporación”, “la ciudadanía” y “usted” en formularios.
- **Umbrales numéricos editoriales:** no definidos en esta versión; reglas cualitativas.
- **Cierre:** sin aprobación formal, por decisión del usuario, igual que T0.1 y T0.2.

## 3. Fuentes

- `web-legacy/wp-content/uploads/2012/10/Logo-Centro-Minero.png` (logo PNG 187×212, SHA-256 `673c5eb0f72ac495bfce9ba63e18a2b4ba46ba866f2c7e3661ed70793e50c682`).
- Kit y estilos oficiales de GOV.CO:
  - `https://cdn.www.gov.co/assets/images/logoGovCO.png`
  - `https://cdn.www.gov.co/assets/images/Vertical-Color.svg`
  - `https://www.gov.co/uploads/53cb9900-1f6d-4d95-81a1-02e02efbe3be.svg`
- Marca País Colombia: `https://www.colombia.co/sites/default/files/marca-pais/media/images/logo-procolombia-es_0_0.png`.
- `Sitio Web.md` versión 1.1, WCAG 2.1 AA y Resolución 1519 de 2020.

## 4. Paleta

La extracción del logo arrojó:

- Verde institucional: `#029735` / `#019934`.
- Verde brillante: `#3ACD3D`.
- Amarillo: `#FEF834`.
- Teales del logo: `#4AAAB5`, `#80B4C6`, `#1E5152`.
- Blanco: `#FFFFFF`.

El verde `#029735` alcanza 3.83:1 sobre blanco; se usa solo para texto grande y controles. Para texto normal se deriva `#007A2B` (5.50:1). El amarillo no se usa como texto ni como fondo de texto. El azul oficial GOV.CO es `#004884` (9.29:1 sobre blanco) y no se sustituye por los teales del logo.

## 5. Tipografía

- **Cuerpo/UI:** Source Sans 3, pesos 400 y 600.
- **Títulos:** Lato, pesos 700 y 900.
- **Licencias:** SIL Open Font License 1.1.
- **Cobertura:** español, incluidas tildes, ñ, ü, ¿ y ¡.
- **Cuerpo mínimo:** 16 px con interlineado 1.5.
- **Escala:** 16, 18, 20, 24, 30, 36 y 48 px.

T0.3 no incluye binarios de fuentes; T1.3 las autoaloja respetando la licencia.

## 6. Activos

`activos.csv` registra cinco activos:

- Logo GOV.CO horizontal PNG.
- Logo GOV.CO vertical SVG.
- Logo GOV.CO SVG.
- Logo Marca País PNG.
- Logo CPGMAE PNG.

Cada registro incluye origen, fecha, formato, checksum SHA-256, licencia o restricción, variantes y ruta local. Los activos oficiales se copiaron sin modificar. El logo CPGMAE no tiene vector; la vectorización queda pendiente de la entidad.

## 7. Guía editorial

`guia-editorial.md` cubre:

1. Voz y tono.
2. Tratamiento institucional.
3. Mayúsculas.
4. Fechas.
5. Números y cifras.
6. Títulos y longitudes.
7. Metadatos de documentos.
8. Texto alternativo.
9. Nombres de archivo.
10. Enlaces.
11. Glosario.

Cada tema tiene ejemplos correctos e incorrectos en la guía y en `reglas-editoriales.csv`. No se fijan límites numéricos de longitud; esa decisión queda para una revisión con la entidad.

## 8. Validación

`validacion.json` registra el resultado de `validate_identity.py`. La validación comprueba:

- Categorías obligatorias de tokens.
- Colores, ratios y sustituciones.
- Restricción del amarillo.
- Dos familias y cuatro pesos como máximo.
- Cobertura declarada del español.
- Cuerpo mínimo de 16 px e interlineado mínimo 1.5.
- Espaciado base 4 y valores px/rem.
- Tema claro y tema oscuro documentados en la versión 2.0.0.
- Activos con origen, checksum y licencia.
- Once temas editoriales y ejemplos.
- Glosario y versión.
- Ausencia de material sin licencia o datos personales.

Resultado: **0 errores y 0 advertencias**.

## 9. Limitaciones

- No existe logo vectorial ni manual de marca; la identidad es provisional.
- La paleta se extrajo de un PNG de baja resolución y puede variar respecto al manual oficial.
- El kit oficial de GOV.CO se consultó en línea; si la entidad entrega una versión actualizada, debe registrarse una nueva versión.
- Los umbrales numéricos editoriales quedan pendientes.
- Impresión/CMYK, favicon e imagen social quedan fuera de esta versión.
- La aprobación formal de la entidad se omitió por decisión del usuario.

## 10. Reproducibilidad

Los scripts de extracción, generación de contrastes y validación son temporales (`/tmp/opencode/t0.3/`) y no forman parte del repositorio. El método, las fuentes, los conteos y los checksums quedan documentados en este README, en `paleta.md` y en `activos.csv`.

## 11. Cierre

T0.3 se declara `Hecha` por decisión del usuario del 17/11/2026. La versión 1.0.0 queda aprobada para consumo de T1.3, con la salvedad de que no hubo acta formal de la entidad. Cualquier cambio de marca, fuente o activo debe generar una nueva versión y revalidar los tokens afectados.
