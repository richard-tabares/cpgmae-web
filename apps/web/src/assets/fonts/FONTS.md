# Fuentes autoalojadas

Las fuentes se incorporan al repositorio como WOFF2 con subconjunto `latin`, que cubre los caracteres del español: tildes, ñ, ü, ¿ y ¡.

## Source Sans 3

- **Uso:** cuerpo, interfaz, formularios y tablas.
- **Pesos:** 400 y 600.
- **Origen del paquete:** `@fontsource/source-sans-3@5.3.1`.
- **Origen upstream:** Adobe Source Sans 3, https://github.com/adobe-fonts/source-sans.
- **Licencia:** SIL Open Font License 1.1. Ver `OFL-SourceSans3.txt`.
- **Archivos y SHA-256:**
  - `source-sans-3-400.woff2`: `0f73f35e08cde0a2f10c109c6e01d71459d97e4099ecd9a50f1b6c0209e4de2b`
  - `source-sans-3-600.woff2`: `14527d193b0e30bc32ef931549a246cdfd286573bb12869b7e052b8101a39d38`

## Lato

- **Uso:** títulos y display.
- **Pesos:** 700 y 900.
- **Origen del paquete:** `@fontsource/lato@5.3.0`.
- **Origen upstream:** https://www.latofonts.com/.
- **Licencia:** SIL Open Font License 1.1. Ver `OFL-Lato.txt`.
- **Archivos y SHA-256:**
  - `lato-700.woff2`: `c447dd7677b419db7b21dbdfc6277c7816a913ffda76fd2e52702df538de0e49`
  - `lato-900.woff2`: `08664859baab5ed98f0bf818ed77e38464ff1826dc6406d5ecbd651409afbd92`

## Uso en la aplicación

`apps/web/src/app/fonts.ts` carga estos archivos con `next/font/local`, con `display: 'swap'` y variables `--font-source-sans` y `--font-lato`. Las variables se aplican al elemento `<html>` para que los tokens tipográficos puedan componer la pila de respaldo.
