# Paleta institucional CPGMAE

**Versión:** 2.0.0
**Fecha:** 2026-12-15
**Fuente:** `assets/cpgmae/logo-origen.png`
**Token fuente:** `tokens.json` → `color`
**Matriz de contraste:** `contrastes.csv`

## 1. Insumo

- Archivo original: `web-legacy/wp-content/uploads/2012/10/Logo-Centro-Minero.png`.
- Copia sin modificar: `assets/cpgmae/logo-origen.png`.
- Dimensiones: 187 × 212 px, PNG RGBA.
- SHA-256: `673c5eb0f72ac495bfce9ba63e18a2b4ba46ba866f2c7e3661ed70793e50c682`.
- Fecha de publicación en WordPress: 2012-10-24.
- No existe logo vectorial ni manual de marca. La vectorización queda pendiente de la entidad.

## 2. Extracción

Se cuantizó el PNG a 12 colores con Pillow (median cut) y se calcularon las frecuencias. Resultado:

| HEX | Píxeles | % del logo | Interpretación |
| :--- | ---: | ---: | :--- |
| `#FFFFFF` | 7.025 | 17,72 % | Blanco de fondo |
| `#3ACD3D` | 4.963 | 12,52 % | Verde brillante / antialias |
| `#029735` | 4.623 | 11,66 % | Verde institucional |
| `#019934` | 4.553 | 11,48 % | Verde institucional (variante de compresión) |
| `#D9F7E0` | 4.018 | 10,14 % | Tinte claro / antialias |
| `#4AAAB5` | 3.986 | 10,05 % | Teal del río / cielo |
| `#80B4C6` | 3.535 | 8,92 % | Azul claro del logo |
| `#1E5152` | 2.814 | 7,10 % | Teal oscuro del logo |
| `#FEF834` | 2.061 | 5,20 % | Amarillo |
| `#FDFFFF` | 1.622 | 4,09 % | Blanco / antialias |
| `#0E9160` | 325 | 0,82 % | Verde de transición |
| `#FFFF52` | 119 | 0,30 % | Amarillo claro / antialias |

### Confianza de la extracción

- **Alta** para el verde institucional, el amarillo y el blanco: son los colores dominantes y consistentes.
- **Media** para los teales del logo: son colores del gráfico, no de la marca tipográfica.
- La compresión y el antialias generan variantes como `#3ACD3D`, `#019934`, `#D9F7E0` y `#FFFF52`.
- Al no existir vector, los valores son aproximados y deben revalidarse cuando la entidad entregue el manual de marca.

## 3. Paleta final

| Token | HEX | RGB | Uso permitido | Restricción |
| :--- | :--- | :--- | :--- | :--- |
| `color.brand.green.100` | `#D9F7E0` | 217,247,224 | Fondo decorativo y superficies suaves | No usar como único indicador de estado |
| `color.brand.green.500` | `#3ACD3D` | 58,205,61 | Acento decorativo y gráficos | No usar para texto normal ni fondo de texto |
| `color.brand.green.600` | `#029735` | 2,151,53 | Texto grande, controles e iconos | No usar para texto normal sobre blanco |
| `color.brand.green.700` | `#007A2B` | 0,122,43 | Texto, enlaces, acciones y controles | Ninguna para texto normal sobre fondos claros |
| `color.brand.green.800` | `#006B25` | 0,107,37 | Hover y active | Ninguna para texto normal sobre blanco |
| `color.brand.green.900` | `#005A2B` | 0,90,43 | Pressed y énfasis | Ninguna para texto normal sobre blanco |
| `color.brand.yellow.400` | `#FEF834` | 254,248,52 | Formas, franjas y decoración | Prohibido como texto, fondo de texto o único indicador |
| `color.brand.teal.300` | `#80B4C6` | 128,180,198 | Documentación del logo | No semántico |
| `color.brand.teal.500` | `#4AAAB5` | 74,170,181 | Documentación del logo | No semántico |
| `color.brand.teal.700` | `#1E5152` | 30,81,82 | Documentación del logo | No semántico |
| `color.gov.blue` | `#004884` | 0,72,132 | Barra y footer GOV.CO, foco | No modificar |

## 4. Variantes accesibles

El verde institucional `#029735` tiene un contraste de 3.83:1 sobre blanco. Cumple el mínimo de 3:1 para texto grande y controles, pero no el 4.5:1 para texto normal.

Por eso se deriva:

- `color.brand.green.700` `#007A2B`: 5.50:1 sobre blanco. Se usa para texto normal, enlaces y fondos de botones con texto blanco.
- `color.brand.green.800` `#006B25`: 6.71:1. Hover y active.
- `color.brand.green.900` `#005A2B`: 8.41:1. Pressed.

El amarillo `#FEF834` tiene 1.12:1 sobre blanco. No se usa para texto ni como fondo de texto. Solo se admite en formas decorativas sin texto encima.

## 5. Azul GOV.CO

El azul oficial es `#004884`, verificado en los estilos y activos de GOV.CO. Contraste: 9.29:1 sobre blanco y 8.67:1 sobre superficie. No se sustituye por los teales del logo.

## 6. Tema oscuro

La versión 2.0.0 define el tema oscuro a partir de una escala neutra oscura y 26 tokens semánticos que sobrescriben los roles equivalentes del tema claro. El tema claro sigue siendo el tema inicial por defecto y los activos oficiales de GOV.CO y Marca Colombia no se modifican.

- Fondo principal `#0A0E0C` y superficie `#111714`.
- Texto principal `#F7FAF8`, texto secundario `#A7B8AE` y borde de control `#82948A`.
- Enlaces `#3ACD3D` con hover `#D9F7E0`.
- Foco `#80B4C6`, con contraste mínimo de 3:1 sobre fondo, superficie y superficie elevada.
- Acciones primarias con el verde institucional y texto blanco; acciones destructivas con rojo oscuro accesible `#C62828`.
- Retroalimentación con fondos oscuros propios y primer plano de alto contraste.
- El amarillo `#FEF834` sigue limitado a formas decorativas.
- La impresión se fuerza al tema claro.

## 7. Matriz de contraste

`contrastes.csv` contiene 66 pares con:

- Color de primer plano y fondo.
- Ratio calculado.
- Tamaño de texto: normal, grande/control o decorativo.
- Uso previsto.
- Resultado y sustitución cuando aplica.

Todos los pares de texto normal cumplen 4.5:1. Los pares de control cumplen 3:1. Los pares decorativos están marcados como prohibidos para texto.

## 8. Reglas de uso

- No usar el amarillo como texto ni como fondo de texto.
- No usar el verde 600 para texto normal sobre blanco.
- No usar los teales del logo como colores semánticos, salvo el token de foco del tema oscuro documentado.
- No inventar tonos fuera de la escala.
- Cualquier nuevo par texto/fondo debe agregarse a `contrastes.csv` y validarse.
- Si la entidad entrega el manual de marca o el logo vectorial, se crea una nueva versión y se revalidan los tokens afectados.

## 9. Fuera de alcance

- Impresión y CMYK: no autorizados en la versión 1.0.
- Temas de alto contraste o personalizables.
- Favicon e imagen social: pendientes de reglas en una versión posterior.
