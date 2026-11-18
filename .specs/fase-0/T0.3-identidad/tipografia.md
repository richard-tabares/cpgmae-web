# Tipografía institucional CPGMAE

**Versión:** 1.0.0
**Fecha:** 2026-11-18
**Fuente única:** `tokens.json` → `typography`
**Decisión:** Source Sans 3 para cuerpo/UI y Lato para títulos.

## 1. Familias

| Rol | Familia | Respaldo | Licencia | Origen |
| :--- | :--- | :--- | :--- | :--- |
| Cuerpo e interfaz | Source Sans 3 | Source Sans Pro, Noto Sans, system-ui, sans-serif | SIL Open Font License 1.1 | https://github.com/adobe-fonts/source-sans |
| Títulos y display | Lato | Source Sans 3, sans-serif | SIL Open Font License 1.1 | https://www.latofonts.com/ |

Ambas familias son sans serif, de licencia abierta y permiten uso y distribución sin costo. Su cobertura Latin Extended incluye los caracteres del español: tildes, ñ, ü, ¿ y ¡.

T0.3 no incluye archivos de fuente. T1.3 las autoaloja con `next/font` o el mecanismo que defina el monorepo, respetando la licencia y el `font-display` accesible.

## 2. Pesos

| Token | Peso | Familia | Uso |
| :--- | ---: | :--- | :--- |
| `typography.weight.regular` | 400 | Source Sans 3 | Texto de cuerpo |
| `typography.weight.semibold` | 600 | Source Sans 3 | Énfasis, etiquetas y UI |
| `typography.weight.bold` | 700 | Lato | H2, H3, H4 |
| `typography.weight.black` | 900 | Lato | H1 y display |

Total: dos familias y cuatro pesos. No se agregan pesos adicionales sin revisar el rendimiento y la licencia.

## 3. Escala

| Token | Tamaño | Rem | Interlineado | Uso |
| :--- | ---: | ---: | ---: | :--- |
| `typography.size.body` | 16 px | 1 | 1.5 | Cuerpo mínimo |
| `typography.size.lead` | 18 px | 1.125 | 1.5 | Entradilla |
| `typography.size.h4` | 20 px | 1.25 | 1.2 | H4 |
| `typography.size.h3` | 24 px | 1.5 | 1.2 | H3 |
| `typography.size.h2` | 30 px | 1.875 | 1.2 | H2 |
| `typography.size.h1` | 36 px | 2.25 | 1.2 | H1 |
| `typography.size.display` | 48 px | 3 | 1.1 | Portada; uso moderado |

Reglas:

- El cuerpo mínimo es 16 px. No se usa texto de lectura por debajo de ese tamaño.
- El interlineado del cuerpo es mínimo 1.5.
- El interlineado de títulos es 1.2 y el de display 1.1.
- La medida recomendada es de 60 a 75 caracteres por línea.
- No se usa texto en mayúsculas sostenidas para párrafos.
- No se usa justificación completa; la alineación es a la izquierda.
- El espaciado entre letras es normal; en H1 y display se permite un ajuste negativo leve de -0.01em.

## 4. Jerarquía

- Un solo `h1` por página.
- La jerarquía no salta niveles.
- Los títulos describen el contenido y no usan “clic aquí”, “más información” ni signos de admiración.
- Los metadatos y textos auxiliares usan 16 px como mínimo y color secundario.

## 5. Accesibilidad

- El texto debe mantener contraste 4.5:1 con su fondo; en textos grandes, 3:1.
- El texto no debe estar incorporado en imágenes cuando pueda ser HTML.
- Los enlaces dentro de párrafos se distinguen por color, subrayado y contexto.
- El zoom al 200 % no debe cortar ni superponer texto.
- Las fuentes se cargan con `font-display: swap` y respaldo del sistema para evitar texto invisible.
- No se usan fuentes decorativas, condensadas extremas ni scripts para contenido institucional.

## 6. Relación con GOV.CO

La barra superior y el footer oficiales conservan la tipografía y los estilos del kit GOV.CO. La tipografía definida aquí aplica al contenido del portal CPGMAE, no a los componentes oficiales de GOV.CO que se incorporan sin modificación.

## 7. Umbrales editoriales

Esta versión no fija límites numéricos de longitud para títulos, descripciones o textos alternativos. La guía editorial usa reglas cualitativas y ejemplos. Los umbrales numéricos se definirán con la entidad en una revisión posterior.

## 8. Fuentes y licencias

- Source Sans 3: Adobe, SIL OFL 1.1. https://github.com/adobe-fonts/source-sans
- Lato: Łukasz Dziedzic, SIL OFL 1.1. https://www.latofonts.com/
- Las licencias deben conservarse junto con los archivos de fuente cuando T1.3 las autoaloje.
