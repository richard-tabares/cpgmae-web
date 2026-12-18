# Plan de Implementación: 014 — Portal público a ancho completo

**Espec de referencia:** `.specs/correcciones/014-portal-publico-ancho-completo.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React y Tailwind CSS con tokens de diseño existentes.
- **Contenedor global:** `PublicShell` mantiene `main` con `mx-auto max-w-7xl px-4 py-8`. Cabecera y footer también usan `max-w-7xl`. No se modifica.
- **Estrategia:** eliminar `max-w-measure` y `mx-auto` de los contenedores raíz de las páginas públicas; conservar `flex flex-col gap-*` y demás clases de layout. No agregar nuevos límites de ancho.
- **Componentes compartidos:** `PageHeader`, `EmptyState`, `ErrorState` y `RichText`.
  - `PageHeader`: quitar `max-w-measure` de la descripción.
  - `EmptyState` / `ErrorState`: quitar `max-w-measure` de la descripción. Son compartidos con el panel administrativo; validar que no genere desbordamientos en admin. Si se requiere aislar el cambio, añadir prop opcional de ancho y aplicar solo en público.
  - `RichText`: conservar el valor por defecto `max-w-measure` para no afectar vistas previas del panel; en todas las páginas públicas pasar explícitamente `className="max-w-none"`.
- **Archivos públicos con contenedor raíz a ajustar:**
  - `apps/web/src/app/(public)/atencion-y-servicios/canales/page.tsx`
  - `apps/web/src/app/(public)/atencion-y-servicios/citas/page.tsx`
  - `apps/web/src/app/(public)/atencion-y-servicios/preguntas-frecuentes/page.tsx`
  - `apps/web/src/app/(public)/atencion-y-servicios/tramites/page.tsx`
  - `apps/web/src/app/(public)/contratacion/[slug]/page.tsx`
  - `apps/web/src/app/(public)/datos-abiertos/[slug]/page.tsx`
  - `apps/web/src/app/(public)/documentos/[slug]/page.tsx`
  - `apps/web/src/app/(public)/eventos/[slug]/page.tsx`
  - `apps/web/src/app/(public)/normatividad/[slug]/page.tsx`
  - `apps/web/src/app/(public)/noticias/[slug]/page.tsx`
  - `apps/web/src/app/(public)/participa/consultas-foros/page.tsx`
  - `apps/web/src/app/(public)/participa/informes/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/informes/[slug]/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/planes/[slug]/page.tsx`
  - `apps/web/src/app/(public)/planes-y-proyectos/proyectos/[slug]/page.tsx`
  - `apps/web/src/app/(public)/pqrsd/page.tsx`
  - `apps/web/src/app/(public)/pqrsd/consulta/page.tsx`
  - `apps/web/src/app/(public)/[...slug]/page.tsx`
  - `apps/web/src/app/(public)/transparencia/[code]/page.tsx` (solo el `article` de página, no la rama de sección con listado)
  - `apps/web/src/features/institutional/page-content.tsx`
- **Errores y 404 públicos:**
  - `apps/web/src/app/(public)/error.tsx`
  - `apps/web/src/app/(public)/not-found.tsx`
  - `apps/web/src/app/(public)/error-servicio/page.tsx`
  - `apps/web/src/app/not-found.tsx`
  - `apps/web/src/app/global-error.tsx`
- **Textos auxiliares y hero:**
  - `apps/web/src/components/content/page-header.tsx`
  - `apps/web/src/components/ui/empty-state.tsx`
  - `apps/web/src/components/ui/error-state.tsx`
  - `apps/web/src/app/(public)/page.tsx` (descripción del hero)
- **RichText en público:**
  - Ya pasan `max-w-none`: `[...slug]`, `noticias/[slug]`, `transparencia/[code]`, `planes-y-proyectos/proyectos/[slug]`, `features/institutional/page-content.tsx`.
  - Falta añadirlo en: `datos-abiertos/[slug]/page.tsx` y `eventos/[slug]/page.tsx`.

## 2. Contratos de Datos y Esquemas

No hay cambios en contratos, API, base de datos ni validaciones.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía:**
  - `PublicShell` → `main.max-w-7xl` (sin cambios)
    - Página pública → contenedor `flex flex-col gap-*` sin `max-w-measure` ni `mx-auto`
      - `PageHeader` con descripción sin límite de ancho
      - `RichText` con `className="max-w-none"` en todas las páginas públicas
      - `EmptyState` / `ErrorState` con descripción sin límite de ancho
      - Listados, tarjetas, formularios y adjuntos mantienen sus clases actuales
- **Manejo de la Matriz de Estados:**
  - `Idle`: renderiza contenido dentro del contenedor de 80rem.
  - `Loading`: no cambia.
  - `Success`: no cambia; contenido y mensajes usan el ancho disponible.
  - `Empty`: `EmptyState` ocupa el ancho disponible.
  - `Error`: `ErrorState` y páginas de error ocupan el ancho disponible.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02, RF-03** | Contenedores raíz de rutas públicas | Eliminar `max-w-measure` y `mx-auto`; conservar `PublicShell` con `max-w-7xl px-4`. |
| **RF-04** | `RichText` en páginas públicas | Pasar `className="max-w-none"` en todos los usos públicos sin cambiar el valor por defecto de `RichText`. |
| **RF-05** | Listados, tarjetas, adjuntos y formularios | No modificar sus grids ni layouts; solo se amplía su contenedor padre. |
| **RF-06** | `PageHeader`, `EmptyState`, `ErrorState`, hero | Quitar `max-w-measure` de descripciones. |
| **RF-07** | Rutas públicas, 404 y errores | Actualizar inventario de archivos listado en la sección 1. |
| **RF-08** | Cabecera, footer, navegación, tema | Sin modificaciones. |
| **RF-09, RF-14** | Contenedores y elementos responsivos | Verificar viewports; no introducir anchos fijos nuevos; revisar tablas/imágenes/adjuntos. |
| **RF-10** | Accesibilidad | No alterar landmarks, encabezados ni foco; ejecutar pruebas a11y existentes. |
| **RF-11, RF-12** | Rutas públicas y páginas de detalle | Renderizado con contenedor amplio y `RichText` sin límite en público. |
| **RF-13** | Layout responsive existente | Conservar `flex-col` y apilado móvil actual. |
| **RF-15, RF-16** | `EmptyState`, `ErrorState`, páginas de error | Quitar límites de contenedor/descripción en público. |
| **RF-17** | Componentes compartidos | Ajustar componentes con validación en admin o aislar mediante prop si se detecta regresión. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contenedores raíz del portal público**
  - [x] Eliminar `max-w-measure` y `mx-auto` de los contenedores raíz de las rutas públicas listadas.
  - [x] Ajustar `transparencia/[code]/page.tsx` solo en el `article` de página, manteniendo intacta la rama de listado de sección.
  - [x] Ajustar `features/institutional/page-content.tsx` para que el `article` ocupe el ancho disponible.
  - [x] Revisar que ningún contenedor público restante conserve un ancho máximo menor a `max-w-7xl`.

- [x] **Fase 2: Textos y componentes compartidos**
  - [x] Quitar `max-w-measure` de la descripción en `components/content/page-header.tsx`.
  - [x] Quitar `max-w-measure` de la descripción del hero en `(public)/page.tsx`.
  - [x] Quitar `max-w-measure` de las descripciones en `components/ui/empty-state.tsx` y `components/ui/error-state.tsx`.
  - [x] Añadir `className="max-w-none"` a los usos públicos de `RichText` que aún no lo tienen (`datos-abiertos/[slug]` y `eventos/[slug]`).
  - [x] Mantener sin cambios el valor por defecto de `RichText` para no alterar las vistas previas del panel administrativo.
  - [x] Verificar que `EmptyState` y `ErrorState` no generen desbordes en las pantallas administrativas que los consumen.

- [x] **Fase 3: Páginas de error y 404**
  - [x] Ajustar `(public)/error.tsx`, `(public)/not-found.tsx` y `(public)/error-servicio/page.tsx`.
  - [x] Ajustar `app/not-found.tsx` y `app/global-error.tsx`.
  - [x] Verificar que los estados de error/404 sigan centrados visualmente cuando corresponda y no desborden en móvil.

- [x] **Fase 4: Verificación contra Criterios de Aceptación**
  - [x] Revisar con viewports de 320, 768, 1024, 1440 y 2560 px que el contenido ocupe hasta 80rem, alineado a la izquierda y sin scroll horizontal.
  - [x] Probar rutas representativas: portada, noticia, página institucional, transparencia, PQRSD, búsqueda, 404 y error.
  - [x] Confirmar que listados y formularios conservan sus columnas y estructura vertical.
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`, `pnpm --filter @cpgmae/web typecheck`, `pnpm --filter @cpgmae/web test` y pruebas a11y/e2e aplicables.
  - [x] Validar cumplimiento de todos los RF de la spec.
