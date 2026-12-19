# Plan de Implementación: 022 — Enlaces descriptivos y ayuda de tipologías PQRSD

**Espec de referencia:** `.specs/correcciones/022-enlaces-descriptivos-ayuda-pqrsd.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Next.js App Router, React, TypeScript estricto, Tailwind CSS, lucide-react, Vitest/Testing Library y Playwright.
- **Archivos a modificar:**
  - `apps/web/src/components/content/content-card.tsx`: agregar nombre accesible “Leer más sobre `<título>`” al enlace de detalle.
  - `apps/web/src/app/(public)/page.tsx`: reemplazar los textos genéricos de los enlaces de secciones por textos descriptivos.
  - `apps/web/src/components/layout/site-footer.tsx`: reemplazar el texto fijo “Red social” por la etiqueta derivada de cada URL.
  - `apps/web/src/components/ui/field.tsx`: agregar soporte opcional de `labelAction` para ubicar acciones a la derecha de la etiqueta.
  - `apps/web/src/components/ui/select.tsx`: agregar soporte opcional de `labelAction` y pasarlo a `Field`.
  - `apps/web/src/features/pqrsd/pqrsd-form.tsx`: agregar el icono de ayuda a la derecha del título del campo Tipo con panel flotante más ancho.
- **Archivo nuevo:**
  - `apps/web/src/lib/social-links.ts`: funciones puras para derivar etiquetas visibles y nombres accesibles únicos de redes sociales.
- **Pruebas:**
  - `apps/web/src/components/content/content-card.test.tsx`: nuevo.
  - `apps/web/src/lib/social-links.test.ts`: nuevo.
  - `apps/web/src/components/layout/site-footer.test.tsx`: nuevo, con mock de `next/image`.
  - `apps/web/src/features/pqrsd/pqrsd-form.test.tsx`: ampliar.
  - `e2e/public.spec.ts`: ampliar con enlaces descriptivos de portada y ayuda PQRSD.
- **Sin cambios:** API, contratos, base de datos, panel administrativo, reglas de PQRSD, adjuntos, rutas y estilos generales.

## 2. Contratos de Datos y Esquemas

No se crean contratos ni migraciones. Se definen utilidades locales:

```typescript
// apps/web/src/lib/social-links.ts
const NETWORK_LABELS: Record<string, string> = {
  'facebook.com': 'Facebook',
  'instagram.com': 'Instagram',
  'x.com': 'X',
  'twitter.com': 'X',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'linkedin.com': 'LinkedIn',
  'tiktok.com': 'TikTok',
}

export type SocialLinkEntry = {
  url: string
  label: string
  accessibleName: string
}

export function socialLinkLabel(url: string): string
export function socialLinkEntries(urls: string[]): SocialLinkEntry[]
```

Reglas:
- Normalizar el hostname eliminando `www.` y pasando a minúsculas.
- Usar `NETWORK_LABELS[host]` si existe; si no, usar el hostname.
- Si la URL no es HTTP/HTTPS o es inválida, devolver `Red social oficial`.
- `socialLinkEntries` garantiza nombres accesibles distintos cuando hay etiquetas repetidas, añadiendo dominio/ruta o un sufijo estable.
- En `PqrsdForm`, definir `TYPE_EXAMPLES: Record<PqrsdType, string>` con un ejemplo por cada valor de `PQRSD_TYPES`, reutilizando `TYPE_LABELS` existente.

Ejemplos de textos propuestos para PQRSD:

| Tipología | Ejemplo |
|---|---|
| Petición | Solicito que se me informe el estado de un trámite o se expida una copia de un documento. |
| Queja | Presento una inconformidad por el trato recibido o por la forma en que se prestó un servicio. |
| Reclamo | Reclamo porque no se respondió una solicitud dentro del término o porque se presentó un error en la atención. |
| Solicitud de información | Solicito conocer el presupuesto ejecutado, los contratos o la información pública de la entidad. |
| Denuncia | Denuncio una posible irregularidad o conducta que afecta el interés público. |
| Sugerencia o propuesta | Sugiero una mejora en los servicios, canales de atención o contenidos del portal. |

## 3. Estrategia de Componentes y UI (React)

- **`ContentCard`:**
  - Mantener el texto visible “Leer más”.
  - Agregar `aria-label` al `Link` de detalle con el valor `Leer más sobre ${title}`; si el título está vacío, usar `Leer más`.
  - El enlace del título conserva su comportamiento actual.
- **Portada (`page.tsx`):**
  - Noticias: visible “Ver todas las noticias”.
  - Proyectos y convenios: visible “Ver todos los proyectos y convenios”.
  - Datos abiertos: visible “Ver todos los datos abiertos”.
  - Calendario de actividades: visible “Ver todas las actividades”.
  - No cambiar `href`, estilos ni disposición.
- **Footer (`site-footer.tsx`):**
  - Calcular entradas con `socialLinkEntries(socialLinks)`.
  - Renderizar `label` como texto visible del enlace.
  - Cuando `accessibleName !== label`, aplicar `aria-label={accessibleName}` para distinguir destinos duplicados.
  - Mantener `target="_blank"`, `rel="noopener noreferrer"` e icono decorativo actuales.
- **Field (`field.tsx`) y Select (`select.tsx`):**
  - Agregar prop opcional `labelAction?: ReactNode` en `Field` y renderizarla a la derecha de la etiqueta en una fila flex.
  - Agregar `labelAction` en `Select` y pasarla a `Field`, manteniendo etiqueta, descripción y error.
- **PQRSD (`pqrsd-form.tsx`):**
  - Agregar `description="Usa el icono de ayuda junto al título para ver ejemplos de cada tipología."` al `Select` de tipo.
  - Pasar como `labelAction` un contenedor relativo con:
    - Botón de icono `Info` con `aria-label="Ayuda para elegir el tipo de PQRSD"`, `title`, `aria-expanded`, `aria-controls="pqrsd-type-help"`.
    - Estado local `helpOpen` que inicia en `false`.
    - Apertura con `onMouseEnter` en el contenedor y `onFocus` en el botón.
    - Cierre con `onMouseLeave` en el contenedor, `onBlur` en el botón y `Escape` en `onKeyDown`.
    - Panel absoluto a la derecha del campo con `<section id="pqrsd-type-help" aria-labelledby="pqrsd-type-help-title">`, `<h2>`, párrafo y `<dl>` con los seis ejemplos.
    - El panel solo se renderiza cuando `helpOpen` es verdadero.
  - Estilos con tokens existentes (`rounded-md border border-border bg-surface p-4`, `font-heading`, `font-body`, `text-muted`, `shadow-md`), ancho `w-[28rem] max-w-full` relativo al campo y `z-30`.
  - No modificar validación, envío, orden de campos existentes ni lógica de archivos/anónimo.
- **Accesibilidad:**
  - Nombres accesibles de enlaces distintos y descriptivos.
  - Icono de ayuda operable por teclado, mouse y toque; `aria-expanded` y `aria-controls` actualizados.
  - Panel con encabezado `h2` y `<dl>` con relaciones término-descripción claras; oculto del DOM cuando no está abierto.
  - Foco visible existente en todos los enlaces y controles.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-06, RF-08** | `field.tsx`, `select.tsx`, `pqrsd-form.tsx` | Icono a la derecha del título del campo Tipo y panel flotante ancho oculto por defecto que se muestra al pasar el mouse o enfocar. |
| **RF-02** | `content-card.tsx` | `aria-label` del enlace de detalle con el título del contenido. |
| **RF-03** | `page.tsx` | Textos visibles descriptivos en los enlaces de secciones. |
| **RF-04, RF-09, RF-10, RF-13** | `social-links.ts`, `site-footer.tsx` | Etiqueta derivada del dominio, textos visibles por red y nombre accesible único en duplicados. |
| **RF-05, RF-07** | Todos los componentes modificados | No se alteran `href`, `target`, rutas ni manejadores de navegación. |
| **RF-11** | `social-links.ts` | Fallback `Red social oficial` para URLs inválidas. |
| **RF-12** | `content-card.tsx` | Respaldo del nombre accesible cuando no hay título. |
| **RF-14** | `pqrsd-form.tsx` | Layout responsive existente y flujo natural de lectura. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Enlaces descriptivos**
  - [x] Actualizar `content-card.tsx` con nombre accesible “Leer más sobre `<título>`”.
  - [x] Actualizar los cuatro enlaces de secciones de `page.tsx` con textos visibles descriptivos.
  - [x] Crear `social-links.ts` con `socialLinkLabel` y `socialLinkEntries`.
  - [x] Actualizar `site-footer.tsx` para usar las etiquetas derivadas y conservar URLs/comportamiento.
- [x] **Fase 2: Ayuda PQRSD**
  - [x] Agregar `TYPE_EXAMPLES` con los seis ejemplos.
  - [x] Agregar prop `labelAction` a `Field` y `Select`, y ubicar el icono de ayuda justo al final del texto del título del campo Tipo.
  - [x] Ampliar el panel de ayuda a `28rem` de ancho máximo manteniendo el ajuste al viewport.
  - [x] Agregar descripción al campo Tipo que remite al icono de ayuda.
  - [x] Renderizar el panel flotante solo al pasar el mouse, enfocar o tocar el icono, con `aria-labelledby`, `h2`, párrafo y `<dl>`.
- [x] **Fase 3: Pruebas unitarias y de componentes**
  - [x] Crear `content-card.test.tsx` verificando el nombre accesible del enlace de detalle y el respaldo sin título.
  - [x] Crear `social-links.test.ts` para dominios conocidos, desconocidos, URL inválida y duplicados.
  - [x] Crear `site-footer.test.tsx` verificando textos y nombres accesibles de redes sociales.
  - [x] Ampliar `pqrsd-form.test.tsx` verificando que la ayuda está oculta por defecto, se muestra al pasar el mouse o enfocar, se oculta al salir y contiene las seis tipologías con sus ejemplos.
  - [x] Ampliar `select.test.tsx` verificando que la acción opcional se renderiza junto al selector.
- [x] **Fase 4: E2E y accesibilidad**
  - [x] Ampliar `e2e/public.spec.ts` con los enlaces descriptivos de la portada y la ayuda de tipologías en `/pqrsd`.
  - [x] Verificar que los enlaces conservan sus `href` y que no aparecen textos genéricos en los casos cubiertos.
- [x] **Fase 5: Verificación final**
  - [x] Ejecutar `pnpm --filter @cpgmae/web lint`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web typecheck`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web build`.
  - [x] Ejecutar `pnpm test:a11y` o la suite E2E correspondiente y revisar que no haya regresiones.
