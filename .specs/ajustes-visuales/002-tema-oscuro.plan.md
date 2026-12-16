# Plan de Implementación: 002-Tema oscuro del portal público y del panel administrativo

**Espec de referencia:** `.specs/ajustes-visuales/002-tema-oscuro.spec.md`

## 1. Arquitectura Técnica y Stack
- **Fuente única de identidad:** `.specs/fase-0/T0.3-identidad/tokens.json` (2.0.0), `tokens.schema.json`, `contrastes.csv`, `paleta.md`, `tokens.md`, `version.json`, `CHANGELOG.md`.
- **Generador de tokens:** `apps/web/src/lib/design-tokens/generate.ts`, `types.ts`; script `apps/web/scripts/generate-tokens.ts`; salidas `apps/web/src/styles/tokens.generated.css` y `apps/web/src/lib/design-tokens/tokens.generated.ts`.
- **Estilos globales:** `apps/web/src/styles/globals.css`.
- **Núcleo de tema:** `apps/web/src/lib/theme/theme.ts` (tipos, nombres de cookie, parseo Zod, escritura de cookie), `apps/web/src/lib/theme/theme-provider.tsx` (contexto cliente y contenedor temático), `apps/web/src/lib/theme/theme.server.ts` (lectura de cookie en servidor con `next/headers`).
- **Control de tema:** `apps/web/src/components/ui/theme-toggle.tsx`; exportado desde `apps/web/src/components/ui/index.ts`.
- **Integración de portales:**
  - Público: `apps/web/src/app/(public)/layout.tsx`, `apps/web/src/components/layout/public-shell.tsx`, `site-header.tsx`.
  - Catálogo interno: `apps/web/src/app/(internal)/diseno/page.tsx`.
  - Administrativo: `apps/web/src/app/(auth)/layout.tsx`, `apps/web/src/app/(admin)/gestion/layout.tsx`, `apps/web/src/components/layout/admin-shell.tsx`, `admin-header.tsx`.
  - Raíz: `apps/web/src/app/layout.tsx` (mover `ToastProvider` al ámbito temático de cada portal).
- **Estado:** React Context por portal inicializado desde cookie leída en servidor; cookies independientes `cpgmae.theme.public` y `cpgmae.theme.admin`.
- **Librerías:** Next.js App Router, React, Tailwind CSS, Zod y `lucide-react` (iconos `Sun`/`Moon`) ya presentes; no se agregan dependencias.
- **Backend:** sin cambios en API, base de datos, `packages/contracts` ni `packages/api-client`.

## 2. Contratos de Datos y Esquemas

### Tipos y esquema de preferencia
```ts
// apps/web/src/lib/theme/theme.ts
import { z } from 'zod'

export const themeSchema = z.enum(['light', 'dark'])
export type Theme = z.infer<typeof themeSchema>

export const portalSchema = z.enum(['public', 'admin'])
export type Portal = z.infer<typeof portalSchema>

export const THEME_COOKIE_NAMES = {
  public: 'cpgmae.theme.public',
  admin: 'cpgmae.theme.admin',
} as const satisfies Record<Portal, string>

export function parseThemeCookie(value: string | undefined): Theme {
  const parsed = themeSchema.safeParse(value)
  return parsed.success ? parsed.data : 'light'
}
```

### Contrato de cookie
- Nombre: uno por portal según `THEME_COOKIE_NAMES`.
- Valor: `light` o `dark`.
- Atributos: `path=/`, `max-age=31536000`, `SameSite=Lax`, `Secure` en producción, sin `HttpOnly` porque el cliente actualiza la preferencia.
- Escritura cliente con `document.cookie` envuelta en `try/catch`; fallo de escritura no bloquea el cambio en memoria.
- Lectura servidor con `cookies()` de `next/headers`; valor ausente o inválido devuelve `light`.

### Estructura de tokens oscuros en `tokens.json`
```json
{
  "meta": {
    "version": "2.0.0",
    "theme": "light",
    "darkTheme": true
  },
  "color": {
    "neutral": { "0": { "$value": "#FFFFFF" } },
    "semantic": { "text": { "primary": { "$value": "{color.neutral.900}" } } },
    "dark": {
      "neutral": { "0": { "$type": "color", "$value": "#..." } },
      "semantic": {
        "text": {
          "primary": { "$type": "color", "$value": "{color.dark.neutral.50}" },
          "secondary": { "$type": "color", "$value": "..." },
          "inverse": { "$type": "color", "$value": "..." },
          "link": { "$type": "color", "$value": "..." },
          "link-hover": { "$type": "color", "$value": "..." }
        },
        "background": { "$type": "color", "$value": "..." },
        "surface": { "$type": "color", "$value": "..." },
        "border": { "subtle": {}, "control": {} },
        "action": { "primary": {}, "primary-hover": {}, "primary-active": {}, "danger": {}, "danger-hover": {}, "danger-active": {} },
        "focus": { "$type": "color", "$value": "..." },
        "focus-inverse": { "$type": "color", "$value": "..." },
        "feedback": { "success": { "fg": {}, "bg": {} }, "warning": { "fg": {}, "bg": {} }, "error": { "fg": {}, "bg": {} }, "info": { "fg": {}, "bg": {} } }
      }
    }
  }
}
```
- Los valores hex definitivos se eligen manteniendo la paleta institucional y se validan contra `contrastes.csv`.
- El generador mapea `color.dark.semantic.*` a las mismas variables `--color-*` del tema claro y `color.dark.neutral.*` a `--color-dark-neutral-*`, emitiendo un bloque `[data-theme='dark'] { ... }` separado.
- El generador emite además un bloque `@media print` que restablece las variables semánticas claras dentro de `[data-theme='dark']`.
- Cada token generado expone `theme: 'light' | 'dark'` para distinguir duplicados de variable CSS entre temas y mostrarlos en el catálogo.
- `tokens.schema.json` debe permitir `darkTheme: true` y la rama `color.dark`.

## 3. Estrategia de Componentes y UI (React)
- **Jerarquía de Componentes:**
  - `PortalTheme` (cliente, inicializado por servidor con `initialTheme` y `portal`)
    - `ThemeContext.Provider`
    - `ToastProvider` (se mueve desde el layout raíz para que las notificaciones hereden el tema)
    - Contenedor `div[data-theme][style={{ colorScheme }}]` con `min-h-screen bg-background text-foreground`
      - `PublicShell` / `AuthLayout` / `AdminShell` / catálogo
        - `ThemeToggle` en encabezados
- **`PortalTheme`:**
  - Renderiza `data-theme="light"|"dark"` y `colorScheme` desde el primer render del servidor usando el valor de cookie, evitando destello.
  - `toggleTheme()` alterna estado en memoria, escribe la cookie solo del portal activo y actualiza `data-theme` sin recargar.
  - Anuncia el cambio en una región `aria-live="polite"` sin mover el foco.
  - Si la escritura de cookie falla, mantiene el cambio en la sesión actual.
- **`ThemeToggle`:**
  - `<button type="button" aria-pressed={theme === 'dark'}>` con icono `Moon`/`Sun` decorativo, texto visible "Tema oscuro" y nombre accesible estable.
  - Operable con teclado por ser botón nativo; conserva foco al alternar.
- **Integración por portal:**
  - `(public)/layout.tsx`: lee `cpgmae.theme.public`, envuelve `PublicShellFromApi` en `PortalTheme portal="public"`.
  - `(auth)/layout.tsx`: lee `cpgmae.theme.admin`, envuelve el layout de acceso en `PortalTheme portal="admin"` y agrega `ThemeToggle` en su encabezado.
  - `(admin)/gestion/layout.tsx`: lee `cpgmae.theme.admin`, tras `requireSession()` envuelve el contenido en `PortalTheme portal="admin"`.
  - `(internal)/diseno/page.tsx`: lee `cpgmae.theme.public`, envuelve el catálogo en `PortalTheme portal="public"` y agrega `ThemeToggle` en su encabezado.
  - `SiteHeader` y `AdminHeader` incorporan `ThemeToggle` junto a las acciones existentes.
  - `RootLayout` conserva fuentes y metadata; deja de montar `ToastProvider` global.
- **Cobertura de componentes:**
  - Reemplazar utilidades con neutros primitivos por tokens semánticos en `button.tsx`, `badge.tsx`, `skeleton.tsx`, `select.tsx`, `dialog.tsx`, `text-field.tsx` y `textarea.tsx`; si falta un token semántico (por ejemplo overlay o deshabilitado), se agrega primero a `tokens.json` y a la matriz de contraste.
  - `GovCoBar` y la franja GOV.CO del footer usan colores oficiales fijos (`--color-gov-blue` y blanco institucional) sin heredar tokens oscuros.
  - El logotipo oficial y Marca Colombia se ubican sobre contenedor de fondo claro institucional (`bg-neutral-0`) cuando el contraste lo requiera, sin modificar el activo.
  - Contenido embebido e imágenes editoriales no reciben filtros ni inversión.
- **Matriz de Estados:**
  - `Inicial`: tema claro por ausencia de cookie.
  - `Claro activo`: `data-theme="light"`, `aria-pressed="false"`, `color-scheme: light`.
  - `Oscuro activo`: `data-theme="dark"`, `aria-pressed="true"`, `color-scheme: dark`, transición limitada a colores y bordes con duración de tokens.
  - `Preferencia inválida`: `parseThemeCookie` devuelve `light`.
  - `Almacenamiento no disponible`: cambio solo en memoria, sin error visible.
  - `Impresión`: bloque `@media print` fuerza tokens claros.
  - `Movimiento reducido`: regla global existente anula transiciones.
  - `Catálogo`: muestra tokens claros y oscuros agrupados, versión 2.0.0 y fecha, con `ThemeToggle` operativo.

## 4. Matriz de Cobertura EARS (Trazabilidad)
| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01** | `ThemeToggle`, `SiteHeader`, `AdminHeader`, layouts | Botón de alternancia en cada portal. |
| **RF-02** | `parseThemeCookie`, `PortalTheme` | Ausencia de cookie resuelve `light`. |
| **RF-03** | `THEME_COOKIE_NAMES` | Dos cookies con nombres distintos. |
| **RF-04** | `theme.ts`, cookie servidor | Cookie persistente de 1 año por portal. |
| **RF-05** | Layouts separados | Cada portal lee y escribe solo su cookie. |
| **RF-06** | Layouts de `(public)`, `(auth)`, `(admin)`, `(internal)` | `PortalTheme` en cada ámbito. |
| **RF-07** | `tokens.json` 2.0.0 y generador | Valores desde fuente única generada. |
| **RF-08** | `contrastes.csv`, `contrast.test.ts` | Filas oscuras validadas con umbrales. |
| **RF-09** | Token `dark.semantic.focus`, matriz | Contraste 3:1 validado por prueba. |
| **RF-10** | Componentes existentes y catálogo | Iconos/texto/patrón además de color. |
| **RF-11** | `tokens.json`, documentación de identidad | Restricción del amarillo documentada y probada. |
| **RF-12** | `GovCoBar`, `SiteFooter` | Variables oficiales fijas no sobrescritas. |
| **RF-13** | Activos existentes | No se editan logotipos; contenedor claro si aplica. |
| **RF-14** | `generate.ts`, `tokens.generated.css` | Bloque `@media print` restablece tema claro. |
| **RF-15** | `globals.css` | Sin filtros ni reglas sobre iframes/PDF/imágenes embebidas. |
| **RF-16** | `theme.server.ts`, `PortalTheme` | Cookie leída en servidor y `data-theme` en primer render. |
| **RF-17** | `PortalTheme.toggleTheme` | Cambio de estado cliente sin navegación. |
| **RF-18** | `PortalTheme` | `color-scheme` aplicado al contenedor temático. |
| **RF-19** | Catálogo `/diseno` | Toggle, tokens oscuros agrupados y pruebas. |
| **RF-20** | `SiteHeader`, `AdminHeader`, auth y catálogo | Botón siempre presente en encabezados. |
| **RF-21** | `toggleTheme` | Actualiza `data-theme` de inmediato. |
| **RF-22** | `writeThemeCookie(portal, theme)` | Escribe solo la cookie del portal activo. |
| **RF-23** | `getPortalTheme(portal)` | Layouts leen cookie al renderizar. |
| **RF-24** | Layouts persistentes | Tema resuelto en servidor sin parpadeo. |
| **RF-25** | `PortalTheme` | Región `aria-live="polite"` con mensaje de cambio. |
| **RF-26** | `ThemeToggle` | El botón no se remonta al alternar. |
| **RF-27** | `ThemeToggle` | Botón nativo con Enter/Espacio. |
| **RF-28** | `scripts/generate-tokens.ts`, `tokens:check` | Regeneración y verificación de deriva. |
| **RF-29** | `ThemeToggle` | `aria-pressed` ligado al tema oscuro. |
| **RF-30** | `PortalTheme` | `style={{ colorScheme: theme }}`. |
| **RF-31** | `globals.css` | Regla `prefers-reduced-motion` existente cubre transiciones. |
| **RF-32** | `parseThemeCookie` | Fallback `light` ante valor inválido. |
| **RF-33** | `theme.ts` escritura cookie | `try/catch` y estado en memoria. |
| **RF-34** | `contrast.test.ts` | Falla si un par oscuro no cumple. |
| **RF-35** | `generate.ts` | Lanza error si falta token o variable CSS. |
| **RF-36** | `generate.ts` bloque impresión | Fuerza tokens claros al imprimir. |
| **RF-37** | Layouts y cookies por portal | Cambio de portal aplica su propia preferencia. |
| **RF-38** | `PortalTheme` + `ToastProvider` | Superposiciones dentro del ámbito temático. |
| **RF-39** | `SiteHeader`, footer | Contenedor claro institucional para logo. |
| **RF-40** | `GovCoBar`, `SiteFooter` | Colores oficiales fuera de tokens oscuros. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Identidad y tokens oscuros 2.0.0**
  - [x] Definir la escala neutra oscura y los tokens semánticos oscuros en `.specs/fase-0/T0.3-identidad/tokens.json`; actualizar `meta.version` a `2.0.0`, fecha, `darkTheme: true` y documentación de identidad (`paleta.md`, `tokens.md`, `version.json`, `CHANGELOG.md`) (RF-07, RF-11).
  - [x] Actualizar `tokens.schema.json` para admitir `darkTheme: true` y la rama `color.dark` (RF-07).
  - [x] Agregar los pares de contraste oscuros a `contrastes.csv` con ratio, uso y resultado (RF-08, RF-09, RF-34).
  - [x] Extender `generate.ts` para resolver `color.dark.*`, emitir `[data-theme='dark']`, incluir `theme` en `GeneratedToken`, validar duplicados por tema y emitir el bloque `@media print` (RF-07, RF-14, RF-35, RF-36).
  - [x] Extender `generate.test.ts` y `contrast.test.ts` para el bloque oscuro, impresión y umbrales (RF-08, RF-14, RF-34, RF-35).
  - [x] Ejecutar `pnpm tokens:generate` y verificar `pnpm tokens:check` (RF-28).
  - [x] Auditar componentes con utilidades `neutral-*` y reemplazarlas por tokens semánticos; agregar antes a la fuente única los tokens faltantes (RF-06, RF-07, RF-10).

- [x] **Fase 2: Núcleo de tema y control accesible**
  - [x] Crear `theme.ts` con `themeSchema`, `portalSchema`, nombres de cookie, `parseThemeCookie` y utilidades de escritura protegida con `try/catch` (RF-02, RF-03, RF-04, RF-22, RF-32, RF-33).
  - [x] Crear `theme.server.ts` con lectura de cookie por portal mediante `cookies()` (RF-16, RF-23).
  - [x] Crear `PortalTheme` con contexto, `data-theme`, `colorScheme`, `aria-live`, escritura de cookie del portal activo y `ToastProvider` integrado (RF-16, RF-17, RF-18, RF-21, RF-22, RF-25, RF-29, RF-30, RF-38).
  - [x] Crear `ThemeToggle` con icono decorativo, texto accesible y `aria-pressed` (RF-01, RF-20, RF-26, RF-27, RF-29).
  - [x] Crear pruebas unitarias de parseo, cookies, independencia por portal, fallo de almacenamiento, teclado, foco, `aria-pressed` y anuncio (RF-02, RF-03, RF-04, RF-05, RF-22, RF-25, RF-26, RF-27, RF-29, RF-32, RF-33).

- [x] **Fase 3: Integración en portales, activos oficiales y catálogo**
  - [x] Integrar `PortalTheme` en `(public)/layout.tsx`, `(auth)/layout.tsx`, `(admin)/gestion/layout.tsx` y `(internal)/diseno/page.tsx`; retirar `ToastProvider` del layout raíz (RF-06, RF-16, RF-23, RF-37, RF-38).
  - [x] Agregar `ThemeToggle` a `SiteHeader`, `AdminHeader`, encabezado de acceso y encabezado del catálogo (RF-01, RF-20).
  - [x] Asegurar que `GovCoBar` y la franja GOV.CO del footer usen colores oficiales fijos; ajustar el contenedor del logo oficial si requiere fondo claro (RF-12, RF-13, RF-39, RF-40).
  - [x] Agregar reglas de movimiento reducido para el cambio de tema y verificar que no se apliquen filtros a contenido embebido (RF-15, RF-31).
  - [x] Actualizar el catálogo `/diseno` para mostrar tokens claros y oscuros, versión 2.0.0 y fecha, con toggle operativo y documentación de estados en ambos temas (RF-19).

- [x] **Fase 4: Verificación contra criterios de aceptación**
  - [x] Ejecutar pruebas unitarias y de accesibilidad del tema, botón, layouts, catálogo y tokens (RF-01 a RF-40 aplicables).
  - [x] Agregar pruebas E2E en `e2e/theme.spec.ts`: tema claro inicial, alternancia, persistencia tras recarga y navegación, independencia público/admin, sin destello, ausencia de errores axe en ambos temas y verificación de impresión clara con `page.emulateMedia({ media: 'print' })` (RF-02, RF-04, RF-05, RF-14, RF-16, RF-19, RF-23, RF-24, RF-36, RF-37).
  - [x] Verificar manualmente teclado, lector de pantalla, zoom 200 %/400 %, contraste en ambos temas y preservación de GOV.CO y contenido embebido.
  - [x] Ejecutar `pnpm tokens:check`, `pnpm --filter @cpgmae/web lint`, `pnpm --filter @cpgmae/web typecheck`, `pnpm --filter @cpgmae/web test`, `pnpm --filter @cpgmae/web test:a11y`, `pnpm --filter @cpgmae/web build` y las pruebas E2E afectadas.
  - [x] No crear commits ni push; actualizar `TASKS.md` solo si el flujo del repositorio lo requiere.
