# Tokens de identidad CPGMAE

**Versión:** 2.0.0
**Fecha:** 2026-12-15
**Fuente única:** `tokens.json`
**Esquema estructural:** `tokens.schema.json`
**Estado:** Aprobada por decisión del usuario; sin acta formal de la entidad.

Los tokens describen la identidad visual del portal público y del panel administrativo. T1.3 los convertirá a Tailwind/CSS; T0.3 no implementa componentes ni hojas de estilo.

## 1. Reglas generales

- Existen tema claro y tema oscuro; el tema claro es el valor inicial por defecto.
- El tema oscuro sobrescribe los tokens semánticos y la escala neutra oscura definidos en `color.dark`; los activos oficiales GOV.CO no se modifican.
- El verde es el color primario.
- El amarillo es exclusivamente decorativo: prohibido como texto, fondo de texto o único indicador de estado.
- El azul oficial de GOV.CO no se modifica ni se sustituye por el azul/teal del logo.
- Todo par texto/fondo está documentado en `contrastes.csv`.
- Los estados nunca dependen solo del color: siempre incluyen texto, icono o patrón.
- El cuerpo mínimo es de 16 px con interlineado mínimo de 1.5.
- El espaciado se basa en una unidad de 4 px.

## 2. Colores de marca

| Token | HEX | RGB | Uso | Restricción |
| :--- | :--- | :--- | :--- | :--- |
| `color.brand.green.100` | `#D9F7E0` | 217,247,224 | Fondo decorativo y superficies suaves | No usar como único indicador de estado |
| `color.brand.green.500` | `#3ACD3D` | 58,205,61 | Acento decorativo y gráficos | No usar para texto normal ni fondo de texto |
| `color.brand.green.600` | `#029735` | 2,151,53 | Texto grande, controles e iconos | No usar para texto normal sobre blanco (3.83:1) |
| `color.brand.green.700` | `#007A2B` | 0,122,43 | Texto, enlaces, botones y controles | Ninguna para texto normal sobre fondos claros |
| `color.brand.green.800` | `#006B25` | 0,107,37 | Hover y active | Ninguna para texto normal sobre blanco |
| `color.brand.green.900` | `#005A2B` | 0,90,43 | Pressed y bordes de énfasis | Ninguna para texto normal sobre blanco |
| `color.brand.yellow.400` | `#FEF834` | 254,248,52 | Formas, franjas y acentos decorativos | Prohibido como texto, fondo de texto o único indicador de estado |

Los colores `color.brand.teal.300`, `color.brand.teal.500` y `color.brand.teal.700` documentan el azul/teal del logo. No son tokens semánticos ni sustituyen el azul oficial GOV.CO.

## 3. Azul oficial GOV.CO

| Token | HEX | RGB | Uso |
| :--- | :--- | :--- | :--- |
| `color.gov.blue` | `#004884` | 0,72,132 | Barra GOV.CO, footer oficial, foco y enlaces institucionales |

El valor se verificó en los estilos y activos oficiales de GOV.CO. No se modifica.

## 4. Escala neutra

| Token | HEX | Uso |
| :--- | :--- | :--- |
| `color.neutral.0` | `#FFFFFF` | Fondo y texto inverso |
| `color.neutral.50` | `#F7F7F7` | Superficie y fondos suaves |
| `color.neutral.100` | `#EDEDED` | Separadores y fondos |
| `color.neutral.200` | `#D9D9D9` | Bordes sutiles y divisores |
| `color.neutral.300` | `#BDBDBD` | Bordes decorativos |
| `color.neutral.400` | `#9E9E9E` | Elementos deshabilitados; no texto principal |
| `color.neutral.500` | `#767676` | Texto auxiliar y borde de control; 4.54:1 sobre blanco |
| `color.neutral.600` | `#595959` | Texto secundario; 7.00:1 sobre blanco |
| `color.neutral.700` | `#3D3D3D` | Texto de énfasis y bordes |
| `color.neutral.800` | `#262626` | Superficies oscuras y texto de alto contraste |
| `color.neutral.900` | `#111111` | Texto principal; 18.88:1 sobre blanco |

## 5. Tokens semánticos

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `color.semantic.text.primary` | `#111111` | Texto principal |
| `color.semantic.text.secondary` | `#595959` | Metadatos, ayudas y texto secundario |
| `color.semantic.text.inverse` | `#FFFFFF` | Texto sobre fondos oscuros o verdes |
| `color.semantic.text.link` | `#007A2B` | Enlace por defecto |
| `color.semantic.text.link-hover` | `#006B25` | Enlace en hover |
| `color.semantic.background` | `#FFFFFF` | Fondo principal |
| `color.semantic.surface` | `#F7F7F7` | Tarjetas y superficies |
| `color.semantic.border.subtle` | `#D9D9D9` | Divisores decorativos |
| `color.semantic.border.control` | `#767676` | Borde de campos y controles |
| `color.semantic.action.primary` | `#007A2B` | Acción primaria |
| `color.semantic.action.primary-hover` | `#006B25` | Hover de acción primaria |
| `color.semantic.action.primary-active` | `#005A2B` | Pressed de acción primaria |
| `color.semantic.action.danger` | `#B00020` | Acción destructiva; 7.33:1 con texto blanco |
| `color.semantic.action.danger-hover` | `#8F001A` | Hover de acción destructiva; 9.62:1 con texto blanco |
| `color.semantic.action.danger-active` | `#730015` | Pressed de acción destructiva; 12.07:1 con texto blanco |
| `color.semantic.focus` | `#004884` | Foco sobre fondos claros |
| `color.semantic.focus-inverse` | `#FFFFFF` | Foco sobre fondos verdes u oscuros |
| `color.semantic.overlay` | `rgba(17, 17, 17, 0.6)` | Superposición de diálogos en tema claro |

### Tema oscuro

Los tokens `color.dark.neutral.*` y `color.dark.semantic.*` se aplican cuando el portal usa el tema oscuro:

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `color.dark.semantic.background` | `#0A0E0C` | Fondo principal |
| `color.dark.semantic.surface` | `#111714` | Superficie y tarjetas |
| `color.dark.semantic.text.primary` | `#F7FAF8` | Texto principal |
| `color.dark.semantic.text.secondary` | `#A7B8AE` | Texto secundario y metadatos |
| `color.dark.semantic.text.inverse` | `#FFFFFF` | Texto sobre acciones y azul GOV.CO |
| `color.dark.semantic.text.link` | `#3ACD3D` | Enlace por defecto |
| `color.dark.semantic.text.link-hover` | `#D9F7E0` | Enlace en hover |
| `color.dark.semantic.border.subtle` | `#26332D` | Divisores decorativos |
| `color.dark.semantic.border.control` | `#82948A` | Borde de controles |
| `color.dark.semantic.overlay` | `rgba(0, 0, 0, 0.7)` | Superposición de diálogos |
| `color.dark.semantic.action.primary` | `#007A2B` | Acción primaria |
| `color.dark.semantic.action.primary-hover` | `#006B25` | Hover de acción primaria |
| `color.dark.semantic.action.primary-active` | `#005A2B` | Pressed de acción primaria |
| `color.dark.semantic.action.danger` | `#C62828` | Acción destructiva |
| `color.dark.semantic.action.danger-hover` | `#D32F2F` | Hover de acción destructiva |
| `color.dark.semantic.action.danger-active` | `#A51C24` | Pressed de acción destructiva |
| `color.dark.semantic.focus` | `#80B4C6` | Anillo de foco |
| `color.dark.semantic.focus-inverse` | `#FFFFFF` | Foco sobre acciones |
| `color.dark.semantic.feedback.success.fg/bg` | `#7FE08A` / `#12301D` | Éxito |
| `color.dark.semantic.feedback.warning.fg/bg` | `#FFD166` / `#3A2D0D` | Advertencia |
| `color.dark.semantic.feedback.error.fg/bg` | `#FF8A93` / `#3A1218` | Error |
| `color.dark.semantic.feedback.info.fg/bg` | `#9EC5F0` / `#11263F` | Información |

La escala `color.dark.neutral.*` completa, sus tokens de retroalimentación y el detalle de contraste están en `tokens.json` y `contrastes.csv`. La regla del amarillo decorativo se mantiene igual en ambos temas.

## 6. Retroalimentación

| Estado | Texto/icono | Fondo | Ratio |
| :--- | :--- | :--- | :--- |
| Éxito | `#007A2B` | `#E8F5EC` | 4.90:1 |
| Advertencia | `#7A4B00` | `#FFF4CC` | 6.73:1 |
| Error | `#B00020` | `#FDECEE` | 6.42:1 |
| Información | `#004884` | `#E8EEF7` | 7.97:1 |

Cada estado debe incluir texto e icono; nunca solo color.

## 7. Tipografía

- **Cuerpo e interfaz:** Source Sans 3, pesos 400 y 600.
- **Títulos:** Lato, pesos 700 y 900.
- **Total:** dos familias y cuatro pesos.
- **Licencias:** SIL Open Font License 1.1.
- **Cobertura:** español, incluidas tildes, ñ, ü, ¿ y ¡.

| Token | Tamaño | Rem | Uso |
| :--- | :--- | :--- | :--- |
| `typography.size.body` | 16 px | 1rem | Cuerpo mínimo |
| `typography.size.lead` | 18 px | 1.125rem | Entradilla |
| `typography.size.h4` | 20 px | 1.25rem | H4 |
| `typography.size.h3` | 24 px | 1.5rem | H3 |
| `typography.size.h2` | 30 px | 1.875rem | H2 |
| `typography.size.h1` | 36 px | 2.25rem | H1 |
| `typography.size.display` | 48 px | 3rem | Portada, uso moderado |

Interlineado: cuerpo 1.5, títulos 1.2, display 1.1. Medida recomendada: 60–75 caracteres.

## 8. Espaciado

Base de 4 px. Valores en px y rem:

| Token | px | rem |
| :--- | ---: | ---: |
| `spacing.0` | 0 | 0 |
| `spacing.1` | 4 | 0.25 |
| `spacing.2` | 8 | 0.5 |
| `spacing.3` | 12 | 0.75 |
| `spacing.4` | 16 | 1 |
| `spacing.5` | 20 | 1.25 |
| `spacing.6` | 24 | 1.5 |
| `spacing.8` | 32 | 2 |
| `spacing.10` | 40 | 2.5 |
| `spacing.12` | 48 | 3 |
| `spacing.16` | 64 | 4 |
| `spacing.20` | 80 | 5 |
| `spacing.24` | 96 | 6 |

## 9. Radios, sombras, foco y breakpoints

| Categoría | Tokens |
| :--- | :--- |
| Radios | `radius.none` 0, `sm` 2 px, `md` 4 px, `lg` 8 px, `xl` 12 px, `full` 9999 px |
| Sombras | `shadow.sm` `0 1px 2px rgba(0,0,0,0.08)`, `shadow.md` `0 4px 12px rgba(0,0,0,0.12)` |
| Foco | Anillo de 2 px, offset de 2 px, `#004884` sobre fondos claros, `#80B4C6` en tema oscuro y `#FFFFFF` sobre verdes u oscuros |
| Breakpoints | `xs` 320, `sm` 480, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1440 px |

## 10. Movimiento

Los tokens de movimiento se incorporan en la versión 1.1.0 y forman parte de la fuente única.

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `motion.duration.fast` | 150 ms | Microinteracciones y cambios de estado |
| `motion.duration.normal` | 200 ms | Entrada y salida de notificaciones |
| `motion.duration.slow` | 300 ms | Superficies y transiciones amplias |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` | Cambios de estado |
| `motion.easing.entrance` | `cubic-bezier(0, 0, 0.2, 1)` | Entrada de elementos |
| `motion.easing.exit` | `cubic-bezier(0.4, 0, 1, 1)` | Salida de elementos |

Reglas:

- Con `prefers-reduced-motion: reduce`, las transiciones no esenciales se reducen a 0 ms.
- No se permite movimiento automático sin control del usuario.
- Las animaciones no sustituyen la retroalimentación textual ni el color.

## 11. Consumo por T1.3

T1.3 debe leer `tokens.json` como fuente única y generar sus variables CSS o configuración de Tailwind. No debe duplicar valores ni crear un token semántico nuevo sin actualizar este archivo y `contrastes.csv`.

Los tokens de movimiento forman parte de la identidad desde la versión 1.1.0.
