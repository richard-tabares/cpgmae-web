# Espaciado, radios, sombras, foco y breakpoints

**Versión:** 1.0.0
**Fecha:** 2026-11-18
**Fuente única:** `tokens.json`

## 1. Escala de espaciado

Unidad base: 4 px.

| Token | px | rem | Uso sugerido |
| :--- | ---: | ---: | :--- |
| `spacing.0` | 0 | 0 | Sin espacio |
| `spacing.1` | 4 | 0.25 | Separación mínima |
| `spacing.2` | 8 | 0.5 | Separación entre icono y texto |
| `spacing.3` | 12 | 0.75 | Padding compacto |
| `spacing.4` | 16 | 1 | Padding base y separación de párrafos |
| `spacing.5` | 20 | 1.25 | Separación de bloques |
| `spacing.6` | 24 | 1.5 | Padding de tarjetas |
| `spacing.8` | 32 | 2 | Separación entre secciones |
| `spacing.10` | 40 | 2.5 | Separación amplia |
| `spacing.12` | 48 | 3 | Separación de secciones |
| `spacing.16` | 64 | 4 | Bloques de portada |
| `spacing.20` | 80 | 5 | Separación excepcional |
| `spacing.24` | 96 | 6 | Separación excepcional |

Reglas:

- Todo espaciado debe salir de la escala.
- No se usan valores arbitrarios en píxeles.
- El espaciado no sustituye la jerarquía tipográfica.
- En móvil se reducen los valores altos, pero se conserva la unidad de 4 px.

## 2. Radios

| Token | Valor | Uso |
| :--- | ---: | :--- |
| `radius.none` | 0 | Tablas y bloques rectos |
| `radius.sm` | 2 px | Etiquetas y controles pequeños |
| `radius.md` | 4 px | Botones y campos |
| `radius.lg` | 8 px | Tarjetas |
| `radius.xl` | 12 px | Contenedores destacados |
| `radius.full` | 9999 px | Píldoras y avatares |

No se usan radios decorativos fuera de la escala.

## 3. Sombras

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `shadow.sm` | `0 1px 2px rgba(0,0,0,0.08)` | Tarjetas y controles |
| `shadow.md` | `0 4px 12px rgba(0,0,0,0.12)` | Elevación media |

No se usan sombras para decorar texto ni para sustituir bordes. No hay gradientes decorativos.

## 4. Foco

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `focus.width` | 2 px | Grosor del anillo |
| `focus.offset` | 2 px | Separación del control |
| `focus.style` | solid | Estilo |
| `focus.color` | `#004884` | Foco sobre fondos claros |
| `focus.color-inverse` | `#FFFFFF` | Foco sobre verdes u oscuros |

El foco es visible en todos los elementos interactivos y no se elimina con `outline: none` sin reemplazo. El anillo debe alcanzar 3:1 contra los colores adyacentes.

## 5. Breakpoints

| Token | Valor | Uso |
| :--- | ---: | :--- |
| `breakpoint.xs` | 320 px | Móvil pequeño |
| `breakpoint.sm` | 480 px | Móvil |
| `breakpoint.md` | 768 px | Tableta |
| `breakpoint.lg` | 1024 px | Escritorio |
| `breakpoint.xl` | 1280 px | Escritorio amplio |
| `breakpoint.2xl` | 1440 px | Pantallas grandes |

Los breakpoints son de ancho mínimo. El diseño debe funcionar a 320 px y con zoom al 400 %.

## 6. Tema y movimiento

- Solo existe tema claro.
- No se definen tokens de tema oscuro.
- Los tokens de movimiento, animación y transiciones se definieron en T1.3 y forman parte de `tokens.json` desde la versión 1.1.0.
- No se permite movimiento automático sin control del usuario.
- Se respeta `prefers-reduced-motion` en todos los componentes.
