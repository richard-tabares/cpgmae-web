# Plan de Implementación: 001-Ajustes GOV.CO, footer y menú hover

**Espec de referencia:** `.specs/ajustes-visuales/001-govco-header-footer-menu.spec.md`

## 1. Arquitectura Técnica y Stack
- **Composición pública:** `apps/web/src/components/layout/public-shell.tsx`
- **Barra GOV.CO:** `apps/web/src/components/layout/gov-co-bar.tsx` (se conserva sin renderizar)
- **Footer:** `apps/web/src/components/layout/site-footer.tsx`
- **Menú principal:** `apps/web/src/components/layout/site-navigation.tsx`
- **Tokens:** se conservan `--color-gov-blue` (`#004884`) y las utilidades existentes para una eventual reactivación; no modificar tokens ni `tokens.generated.css`.
- **Pruebas unitarias:** `apps/web/src/components/layout/site-navigation.test.tsx`.
- **Pruebas E2E:** `e2e/smoke.spec.ts`.
- **Librerías:** Next.js `Image`/`Link`, Tailwind, React y Testing Library ya presentes; no agregar dependencias.

## 2. Contratos de Datos y Esquemas
No se requieren nuevos contratos Zod ni cambios en API, base de datos o `packages/contracts`. Se reutilizan:
- `NavItem[]` para el menú principal.
- `PublicSettings` y `readStringSetting` para el nombre del sitio en el footer.
- El activo existente `/assets/govco/logo-govco-horizontal.png`, conservado sin eliminar.

## 3. Estrategia de Componentes y UI (React)
- **Jerarquía de Componentes:**
  - `PublicShell`
    - `GovCoBar`: importación y render comentados temporalmente.
    - `SiteHeader`: visible y sin cambios.
    - `SiteFooter`: bloque azul GOV.CO comentado; resto del footer visible.
    - `SiteNavigation` → `DesktopMenu` con estado de apertura compartido y `MobileMenu` sin cambios funcionales.

- **PublicShell:**
  - Comentar la importación de `GovCoBar`.
  - Comentar el render `<GovCoBar />` dentro del JSX para que la barra superior GOV.CO no se muestre.
  - Mantener `SkipLink`, `SiteHeader`, `main` y `SiteFooter` sin cambios.

- **GovCoBar:**
  - Conservar el archivo y sus estilos actuales (`bg-gov-blue text-inverse`, `h-8`, logotipo horizontal transparente y sin texto "Portal institucional") sin renderizarlo.
  - No eliminar el componente ni el activo para permitir su reactivación futura.

- **SiteFooter:**
  - Comentar el bloque `div.bg-gov-blue text-inverse` que contiene el logotipo GOV.CO y el copyright.
  - Mantener la lista de enlaces de Transparencia y el resto del footer visibles con su fondo y estructura actuales.
  - No modificar el enlace GOV.CO de la sección Enlaces.

- **SiteNavigation / DesktopMenu:**
  - Conservar el estado único `open` para que solo exista un submenú abierto.
  - Mantener manejadores de puntero en el `<li>` que agrupa el botón y el submenú:
    - `onPointerEnter`: abrir solo cuando `pointerType === 'mouse'`.
    - `onPointerLeave`: cerrar el submenú actual.
  - Mantener `onClick` para alternar apertura, `onKeyDown` para Escape con retorno de foco y `onBlur` para cerrar al salir del grupo.
  - Mantener `aria-expanded`, `aria-controls`, `id` del submenú y enlaces con `aria-current`.
  - No modificar el comportamiento de `MobileMenu`.

- **Manejo de la Matriz de Estados:**
  - `Oculto temporal`: barra superior y franja GOV.CO no renderizadas; código comentado.
  - `Closed`: submenú no renderizado o oculto; `aria-expanded="false"`.
  - `Open by pointer`: submenú visible mientras el puntero esté sobre el grupo.
  - `Open by click/keyboard`: alternancia y cierre con Escape o pérdida de foco.
  - `Mobile`: panel existente por toque, sin listeners de hover.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01** | `public-shell.tsx` | Render `<GovCoBar />` comentado en JSX. |
| **RF-02** | `site-footer.tsx` | Bloque `div.bg-gov-blue` comentado en JSX. |
| **RF-03** | `public-shell.tsx` | Importación y JSX de `GovCoBar` conservados como comentario. |
| **RF-04** | `site-footer.tsx` | Bloque del logo GOV.CO y copyright conservado como comentario. |
| **RF-05** | `site-footer.tsx` | Resto del footer sin cambios y visible. |
| **RF-06** | `site-navigation.tsx` | Estado y manejadores de hover, clic y teclado conservados. |
| **RF-07** | `site-navigation.tsx` | `aria-expanded` ligado al estado `open`. |
| **RF-08** | `site-navigation.tsx` | `onPointerEnter` en el `<li>` para abrir con puntero tipo ratón. |
| **RF-09** | `site-navigation.tsx` | `onPointerLeave` en el `<li>` para cerrar al salir del grupo. |
| **RF-10** | `site-navigation.tsx` | Estado único `open` que reemplaza el elemento abierto. |
| **RF-11** | `site-navigation.tsx` | `onClick` existente que alterna el estado. |
| **RF-12** | `site-navigation.tsx` | `onKeyDown` Escape con cierre y retorno de foco al botón. |
| **RF-13** | `site-navigation.tsx` | Puntero sobre `<li>` que incluye botón y submenú. |
| **RF-14** | `site-navigation.tsx` | No modificar `MobileMenu`. |
| **RF-15** | `site-navigation.tsx` | `onBlur` con verificación de `relatedTarget` fuera del grupo. |
| **RF-16** | `site-navigation.tsx` | Guardia `event.pointerType === 'mouse'` antes de abrir. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Ocultar temporalmente las franjas GOV.CO**
  - [x] Comentar la importación y el render de `GovCoBar` en `public-shell.tsx` (RF-01, RF-03).
  - [x] Comentar el bloque azul de logotipo GOV.CO y copyright en `site-footer.tsx` (RF-02, RF-04).
  - [x] Verificar que el resto del footer y el header principal permanezcan visibles sin cambios (RF-05).

- [x] **Fase 2: Conservar el menú principal con hover y accesibilidad**
  - [x] Mantener la apertura/cierre por `onPointerEnter`/`onPointerLeave` con guardia de tipo de puntero en `DesktopMenu` (RF-06, RF-08, RF-09, RF-10, RF-13, RF-16).
  - [x] Mantener clic, Enter, Espacio, Escape y Tab; cierre por pérdida de foco y retorno de foco en Escape (RF-11, RF-12, RF-15).
  - [x] Confirmar que `MobileMenu` no cambia y que `aria-expanded` se mantiene correcto (RF-07, RF-14).

- [x] **Fase 3: Pruebas**
  - [x] Mantener las pruebas unitarias de `SiteNavigation` con cobertura de hover, salida, cambio de submenú, clic, Escape, pérdida de foco y móvil.
  - [x] Actualizar `e2e/smoke.spec.ts` para verificar que la barra y la franja GOV.CO no se muestran y que el footer permanece visible.
  - [x] Verificar que las pruebas existentes de menú de escritorio y móvil sigan pasando.

- [x] **Fase 4: Verificación final**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web build`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web tokens:check`.
  - [x] Ejecutar pruebas de accesibilidad y E2E aplicables (`pnpm test:a11y`, Playwright smoke).
  - [x] Revisar manualmente que las franjas GOV.CO no aparezcan y que el menú hover siga funcionando.
