# Plan de Implementación: Fase 4 — Portal público

**Spec de referencia:** `.specs/fase-4/fase-4-portal-publico.spec.md`
**Fase:** 4 — Portal público.
**Depende de:** T1.2, T1.3, T3.1, T3.3 a T3.8 y T3.10.
**Cubre:** T4.1 a T4.15.
**Estado:** implementado y validado.

## Decisiones acordadas

- Un **par maestro** cubre T4.1 a T4.15; `TASKS.md` enlaza cada tarea a las anclas `#t41`–`#t415`.
- **Contenido solo desde CMS/API**, con estados vacíos accesibles. La navegación y el layout tienen respaldo estructural si faltan menús.
- **Participa, citas, trámites y portafolio** se resuelven con páginas, FAQ, eventos, documentos y enlaces externos; no se crean tablas nuevas.
- **Render:** Server Components con SSR/ISR, caché por tags y revalidación por evento desde la API.
- **PQRSD:** formulario completo con adjuntos (3 × 10 MB), honeypot, CSRF y consulta por radicado/código.
- **SEO:** sitemap desde API, `robots.txt`, metadatos, Open Graph, Twitter Card y JSON-LD.
- **Orden:** Fase 4 completa antes de Fase 5; primero T4.1–T4.3 para dejar la base compartida.
- **Sin commit ni push** sin autorización explícita.

## 1. Análisis de Brecha y Arquitectura Técnica

### 1.1 Estado actual

- `apps/web/src/app/layout.tsx` solo declara `html`, fuentes, `ToastProvider` y el CSS global.
- `apps/web/src/app/page.tsx` es una portada provisional con `APP_NAME` y `APP_DESCRIPTION`.
- `apps/web/src/app/(internal)/diseno/` contiene el catálogo interno de componentes; no es una ruta pública.
- `apps/web/src/components/ui/` tiene botones, enlaces, campos, selects, checkboxes, radios, textareas, alertas, badges, skeletons, spinner, estados vacíos, estados de error, toasts e iconos.
- `apps/web/src/lib/` tiene `app-info`, `catalog-access`, `cn` y generación de tokens; no hay cliente API, sesión, SEO, fechas ni formato.
- `apps/web/next.config.ts` no define rewrites, imágenes ni cabeceras.
- No existe `apps/web/src/middleware.ts`, ni `(public)`, ni `(admin)/gestion`, ni `app/bff/revalidate`.
- La API pública está completa en `/api/v1`: pages, news, documents, media, menus, settings, events, faqs, galleries, transparency, norms, norm-comments, contracts, plans, budgets, reports, projects, datasets, search y pqrsd.
- `packages/contracts` exporta los esquemas de todas las entidades; `packages/api-client` tiene un cliente tipado con `get`, `post`, `put`, `patch`, `delete`, timeout y errores.
- El worker de la API ya envía `POST REVALIDATE_URL` con `{ paths }` y `x-revalidate-secret`.
- La API expone CSRF en `/api/v1/security/csrf`; las mutaciones de `/api/v1` exigen cookie `cpgmae.csrf` y cabecera `x-csrf-token`.
- Los assets de GOV.CO, Marca Colombia y el logo PNG están en `.specs/fase-0/T0.3-identidad/assets/`; no están en `apps/web/public`.

### 1.2 Hallazgos que condicionan el plan

- **Raíz provisional:** `app/page.tsx` debe moverse a `app/(public)/page.tsx`; el layout público se crea en `app/(public)/layout.tsx` sin alterar `(internal)/diseno`.
- **Proxy de desarrollo:** el navegador consume `/api/v1`; en desarrollo Next debe reescribir `/api/:path*` a `http://localhost:3001/api/:path*`. En producción el proxy de la entidad enruta `/api` antes de Next.
- **Catch-all y redirecciones:** un `page.tsx` no puede responder 301; las redirecciones se resuelven en `src/middleware.ts`. El catch-all `(public)/[...slug]` resuelve páginas canónicas y 404.
- **Páginas canónicas:** la API genera URLs `/{section}/{slug}`. El catch-all resuelve páginas por slug y compara la URL generada con la solicitada para evitar rutas falsas.
- **Transparencia y páginas:** `/transparencia/[code]` debe resolver primero el código de sección y luego una página con slug equivalente.
- **Búsqueda:** `searchQuerySchema` exige texto de al menos dos caracteres o un filtro; la página inicial no debe llamar a la API.
- **PQRSD:** el envío es multipart; el cliente actual no soporta `FormData`. Se agrega `postForm` a `packages/api-client`.
- **CSRF:** PQRSD y comentarios normativos deben obtener el token antes de mutar.
- **Revalidación:** el BFF debe validar secreto, cuerpo y rutas; no debe permitir rutas de API, BFF o panel.
- **Brechas de API:** faltan datos de footer, resolución pública de redirecciones, listado público de proyectos normativos, sitemap, metadatos públicos de media y versiones públicas de documentos.
- **Alternativas descartadas:** contenido embebido en el frontend, nuevas tablas para participación/citas, sitemap por scraping de listados paginados y redirecciones generadas en build.

### 1.3 Estructura objetivo

```text
apps/web/
├── public/
│   └── assets/
│       ├── cpgmae/
│       ├── govco/
│       └── marca-colombia/
├── src/
│   ├── middleware.ts
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── global-error.tsx
│   │   ├── not-found.tsx
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   ├── bff/
│   │   │   └── revalidate/route.ts
│   │   ├── (public)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   ├── error.tsx
│   │   │   ├── not-found.tsx
│   │   │   ├── [...slug]/page.tsx
│   │   │   ├── institucional/
│   │   │   ├── galeria/
│   │   │   ├── transparencia/
│   │   │   ├── normatividad/
│   │   │   ├── contratacion/
│   │   │   ├── planes-y-proyectos/
│   │   │   ├── presupuesto/
│   │   │   ├── datos-abiertos/
│   │   │   ├── documentos/
│   │   │   ├── buscar/
│   │   │   ├── noticias/
│   │   │   ├── atencion-y-servicios/
│   │   │   ├── participa/
│   │   │   ├── pqrsd/
│   │   │   ├── politicas/
│   │   │   ├── mapa-del-sitio/
│   │   │   └── error-servicio/
│   │   └── (admin)/
│   │       └── gestion/
│   │           ├── layout.tsx
│   │           └── page.tsx
│   ├── components/
│   │   ├── layout/
│   │   ├── content/
│   │   └── seo/
│   ├── features/
│   │   ├── layout/
│   │   ├── home/
│   │   ├── institutional/
│   │   ├── transparency/
│   │   ├── norms/
│   │   ├── contracts/
│   │   ├── planning/
│   │   ├── documents/
│   │   ├── search/
│   │   ├── news/
│   │   ├── services/
│   │   ├── participation/
│   │   └── pqrsd/
│   └── lib/
│       ├── api/
│       ├── auth/
│       ├── seo/
│       ├── dates.ts
│       ├── format.ts
│       ├── env.ts
│       ├── media.ts
│       ├── navigation.ts
│       └── routes.ts
├── vitest.setup.ts
└── next.config.ts
```

### 1.4 Dependencias y versiones

- Sin dependencias nuevas de interfaz. Se reutilizan Next.js, React, Tailwind, lucide-react, Motion, zustand, Zod y los componentes existentes.
- `@cpgmae/contracts` y `@cpgmae/api-client` se consumen como paquetes del workspace.
- `node:zlib`/`crypto` solo se usan en el BFF si se requiere comparación de secretos.
- No se incorporan carruseles, librerías de tablas, selectores de fechas ni captcha.

### 1.5 Mapa de rutas y fuentes

| Ruta | Archivo principal | Fuente | Tags de caché |
| :--- | :--- | :--- | :--- |
| `/` | `(public)/page.tsx` | news, projects, contracts, datasets, events | `content`, `news`, `projects`, `datasets`, `events` |
| `/institucional` | `(public)/institucional/page.tsx` | pages | `content`, `pages` |
| `/institucional/quienes-somos` | idem | page `quienes-somos` | `content`, `pages` |
| `/institucional/mision-vision` | idem | page `mision-vision` | `content`, `pages` |
| `/institucional/objetivos` | idem | page `objetivos` | `content`, `pages` |
| `/institucional/mipg` | idem | page `mipg` | `content`, `pages` |
| `/institucional/estructura-organica` | idem | redirect a Transparencia | `content` |
| `/galeria` | `(public)/galeria/page.tsx` | galleries, documents | `content`, `galleries` |
| `/galeria/publicaciones` | `(public)/galeria/publicaciones/page.tsx` | documents | `content`, `documents` |
| `/galeria/fotografias` | `(public)/galeria/fotografias/page.tsx` | galleries | `content`, `galleries` |
| `/galeria/[slug]` | `(public)/galeria/[slug]/page.tsx` | gallery | `content`, `galleries` |
| `/transparencia` | `(public)/transparencia/page.tsx` | transparency landing | `content`, `transparency` |
| `/transparencia/[code]` | `(public)/transparencia/[code]/page.tsx` | section o página | `content`, `transparency` |
| `/normatividad` | `(public)/normatividad/page.tsx` | norms | `content`, `norms` |
| `/normatividad/proyectos` | `(public)/normatividad/proyectos/page.tsx` | norm projects | `content`, `norms` |
| `/normatividad/[slug]` | `(public)/normatividad/[slug]/page.tsx` | norm + comments | `content`, `norms` |
| `/contratacion` | `(public)/contratacion/page.tsx` | contracts | `content`, `contracts` |
| `/contratacion/[slug]` | `(public)/contratacion/[slug]/page.tsx` | contract detail | `content`, `contracts` |
| `/planes-y-proyectos` | `(public)/planes-y-proyectos/page.tsx` | plans, reports, projects | `content`, `plans`, `reports`, `projects` |
| `/planes-y-proyectos/planes` | idem | plans | `content`, `plans` |
| `/planes-y-proyectos/planes/[slug]` | idem | plan detail | `content`, `plans` |
| `/planes-y-proyectos/informes` | idem | reports | `content`, `reports` |
| `/planes-y-proyectos/informes/[slug]` | idem | report detail | `content`, `reports` |
| `/planes-y-proyectos/proyectos` | idem | projects | `content`, `projects` |
| `/planes-y-proyectos/proyectos/[slug]` | idem | project detail | `content`, `projects` |
| `/presupuesto` | `(public)/presupuesto/page.tsx` | budgets | `content`, `budgets` |
| `/presupuesto/[year]` | `(public)/presupuesto/[year]/page.tsx` | budget detail | `content`, `budgets` |
| `/datos-abiertos` | `(public)/datos-abiertos/page.tsx` | datasets | `content`, `datasets` |
| `/datos-abiertos/[slug]` | `(public)/datos-abiertos/[slug]/page.tsx` | dataset o página | `content`, `datasets` |
| `/documentos/[slug]` | `(public)/documentos/[slug]/page.tsx` | document + versions | `content`, `documents` |
| `/buscar` | `(public)/buscar/page.tsx` | search | `content`, `search` |
| `/noticias` | `(public)/noticias/page.tsx` | news | `content`, `news` |
| `/noticias/[slug]` | `(public)/noticias/[slug]/page.tsx` | news detail | `content`, `news` |
| `/noticias/categoria/[slug]` | `(public)/noticias/categoria/[slug]/page.tsx` | news by category | `content`, `news` |
| `/noticias/etiqueta/[slug]` | `(public)/noticias/etiqueta/[slug]/page.tsx` | news by tag | `content`, `news` |
| `/noticias/rss.xml` | `(public)/noticias/rss.xml/route.ts` | API RSS | `content`, `news` |
| `/atencion-y-servicios` | `(public)/atencion-y-servicios/page.tsx` | pages, settings, faqs, events | `content`, `settings`, `faqs`, `events` |
| `/atencion-y-servicios/canales` | idem | settings, page | `content`, `settings` |
| `/atencion-y-servicios/citas` | idem | events, settings | `content`, `events` |
| `/atencion-y-servicios/preguntas-frecuentes` | idem | faqs | `content`, `faqs` |
| `/atencion-y-servicios/portafolio` | idem | page | `content`, `pages` |
| `/atencion-y-servicios/tramites` | idem | transparency section, pages | `content`, `transparency` |
| `/participa` | `(public)/participa/page.tsx` | pages, reports, events | `content`, `pages`, `reports` |
| `/participa/rendicion-de-cuentas` | idem | pages, reports | `content`, `reports` |
| `/participa/mecanismos` | idem | pages | `content`, `pages` |
| `/participa/consultas-foros` | idem | events | `content`, `events` |
| `/participa/informes` | idem | reports, documents | `content`, `reports` |
| `/pqrsd` | `(public)/pqrsd/page.tsx` | PQRSD | `content` |
| `/pqrsd/consulta` | `(public)/pqrsd/consulta/page.tsx` | PQRSD lookup | `content` |
| `/politicas/terminos` | `(public)/politicas/terminos/page.tsx` | page | `content`, `pages` |
| `/politicas/privacidad` | idem | page | `content`, `pages` |
| `/politicas/derechos-de-autor` | idem | page | `content`, `pages` |
| `/politicas/accesibilidad` | idem | page | `content`, `pages` |
| `/mapa-del-sitio` | `(public)/mapa-del-sitio/page.tsx` | menús, rutas, transparencia | `content` |
| `[...slug]` | `(public)/[...slug]/page.tsx` | páginas canónicas y 404 | `content`, `pages` |
| `/error-servicio` | `(public)/error-servicio/page.tsx` | error de dependencia | `content` |

### 1.6 Renderizado, caché y revalidación

- Las páginas públicas usan Server Components por defecto.
- Los componentes cliente se limitan a menú móvil, desplegables, búsqueda, formularios, acordeón, tabs y copiado.
- `createServerApi({ tags, cookies })` crea un cliente con `fetch` que añade `next: { revalidate: 300, tags: ['content', ...tags] }`.
- Las lecturas públicas usan `revalidate: 300`; el sitemap usa `revalidate: 300`.
- La API revalida por evento; el BFF ejecuta `revalidateTag('content')`, `revalidatePath(path)` y `revalidatePath('/sitemap.xml')`.
- No se usa `unstable_cache` para sesión ni para PQRSD.
- Las rutas administrativas y las mutaciones usan `cache: 'no-store'`.
- El middleware mantiene una caché en memoria de redirecciones con TTL de 5 minutos y un máximo de 500 entradas; la API y el BFF no comparten esa memoria, por lo que un cambio de redirección puede tardar hasta cinco minutos en reflejarse.
- `next.config.ts` define `rewrites()` con `beforeFiles` para `/api/:path*` cuando `API_PROXY_URL` está definido.

### 1.7 Convenciones

- Archivos y carpetas en kebab-case; componentes en PascalCase; funciones en camelCase.
- Esquemas Zod con sufijo `Schema`; tipos inferidos con `z.infer`.
- Prohibido `any`; usar `unknown` con validación.
- Textos visibles en español y centralizados en los componentes o en `features/*/copy.ts` cuando se reutilicen.
- Fechas y moneda con `Intl` y `America/Bogota`.
- No se duplican reglas de negocio de la API.
- No se agregan comentarios salvo que aporten contexto no evidente.

### 1.8 Orden de implementación

1. Contratos y ajustes de API de la sección 3.
2. Infraestructura web de la sección 2.
3. T4.1, T4.2, T4.3, T4.4 y T4.5.
4. T4.6 a T4.15.
5. Pruebas, accesibilidad, SEO, verificador de enlaces y validación completa.

## 2. Infraestructura Compartida

### 2.1 Variables de entorno

Crear `apps/web/.env.example` y actualizar `.env.example` raíz y `README.md`.

```dotenv
# Web local
API_INTERNAL_URL=http://localhost:3001/api/v1
API_PROXY_URL=http://localhost:3001
SITE_URL=http://localhost:3000
REVALIDATE_SECRET=dev-only-cambia-esta-clave-de-al-menos-32-caracteres
```

- `API_INTERNAL_URL`: URL absoluta que usan Server Components y el middleware.
- `API_PROXY_URL`: solo desarrollo; habilita el rewrite de `/api` en Next.
- `SITE_URL`: origen público para canónicas, sitemap, robots y RSS.
- `REVALIDATE_SECRET`: mismo valor que usa la API para el BFF.

`apps/web/src/lib/env.ts` valida con Zod y permite valores locales por defecto en desarrollo. En producción exige las cuatro variables y falla al construir.

### 2.2 Cliente API de servidor

Archivos:

- `apps/web/src/lib/api/cache.ts`
- `apps/web/src/lib/api/server.ts`
- `apps/web/src/lib/api/client.ts`
- `apps/web/src/lib/api/errors.ts`

```ts
export type ServerApiOptions = {
  tags?: string[]
  revalidate?: number
  withCookies?: boolean
}

export async function createServerApi(options: ServerApiOptions = {}) {
  const cookieStore = options.withCookies === false ? null : await cookies()
  return createApiClient({
    baseUrl: env.API_INTERNAL_URL,
    fetch: createCachingFetch({
      tags: ['content', ...(options.tags ?? [])],
      revalidate: options.revalidate ?? 300,
    }),
    defaultHeaders: cookieStore ? { cookie: cookieStore.toString() } : {},
  })
}
```

- `createCachingFetch` añade `next` al `RequestInit` mediante un tipo local.
- `createBrowserApi` usa `baseUrl: '/api/v1'` y el cliente existente.
- `mapApiError(error)` traduce `HttpApiError`, `NetworkApiError`, `TimeoutApiError` y `ContractApiError` a mensajes en español y conserva `requestId`.

### 2.3 CSRF

Archivos:

- `apps/web/src/lib/api/csrf.ts`
- `apps/web/src/features/pqrsd/api.ts`
- `apps/web/src/features/norms/api.ts`

```ts
export async function getCsrfToken(): Promise<string> {
  const api = createBrowserApi()
  const response = await api.get('/security/csrf', csrfTokenResponseSchema)
  if (response === null) throw new Error('No se pudo obtener el token CSRF.')
  return response.data.token
}
```

- El token se solicita justo antes de la mutación.
- La cabecera `x-csrf-token` se envía junto con la cookie.
- Si la API responde 403 con `csrf_failed`, se renueva el token una vez y se reintenta.
- No se persiste el token en `localStorage`.

### 2.4 Sesión y guardas

Archivos:

- `apps/web/src/lib/auth/session.ts`
- `apps/web/src/lib/auth/guards.ts`
- `apps/web/src/app/(admin)/gestion/layout.tsx`
- `apps/web/src/app/(admin)/gestion/page.tsx`

```ts
export async function getAdminSession(): Promise<AuthMeData | null> {
  const api = await createServerApi({ tags: ['auth'], revalidate: 0, withCookies: true })
  try {
    const response = await api.get('/auth/me', authMeResponseSchema)
    return response?.data ?? null
  } catch (error) {
    if (isUnauthorized(error) || isForbidden(error)) return null
    throw error
  }
}

export async function requireAdminSession(): Promise<AuthMeData> {
  const session = await getAdminSession()
  if (session === null || session.mfaRequired || session.mustChangePassword) {
    redirect('/')
  }
  return session
}
```

- `gestion/layout.tsx` llama `requireAdminSession()`.
- `gestion/page.tsx` es un marcador mínimo sin módulos administrativos; T5.1 lo reemplaza.
- La API sigue validando permisos en cada endpoint.
- No se crea middleware de sesión; la validación en servidor evita falsos positivos por nombres de cookie.

### 2.5 BFF de revalidación

Archivos:

- `apps/web/src/app/bff/revalidate/route.ts`
- `apps/web/src/lib/api/revalidation.ts`

```ts
const pathSchema = z
  .string()
  .min(1)
  .max(2000)
  .regex(/^\/(?!api(?:\/|$)|bff(?:\/|$)|gestion(?:\/|$))[A-Za-z0-9\-._~/]*$/)

export const revalidateRequestSchema = z.object({
  paths: z.array(pathSchema).min(1).max(100),
})
```

- `POST` valida `x-revalidate-secret` con comparación de tiempo constante.
- Valida el cuerpo con Zod.
- Ejecuta `revalidateTag('content')`, `revalidatePath(path)` para cada ruta y `revalidatePath('/sitemap.xml')`.
- Responde `200` con `{ revalidated: true, paths }`.
- Errores: `401` secreto inválido, `422` cuerpo o ruta inválida, `500` fallo interno.
- `GET` y otros métodos responden `405` por ausencia de export.

### 2.6 Componentes de layout

Crear en `apps/web/src/components/layout/`:

- `gov-co-bar.tsx`: barra superior con logo GOV.CO y enlace externo.
- `site-header.tsx`: identidad, buscador y menú.
- `main-nav.tsx`: navegación de escritorio con desplegables accesibles.
- `mobile-nav.tsx`: panel móvil con foco gestionado.
- `site-footer.tsx`: datos de contacto, redes, políticas y enlaces.
- `skip-link.tsx`: enlace de salto.
- `breadcrumbs.tsx`: migas con `BreadcrumbList`.
- `public-shell.tsx`: composición reutilizable para layout, 404 global y errores.
- `search-form.tsx`: formulario GET reutilizable en header y páginas.

Reglas:

- `MainNav` y `MobileNav` son Client Components.
- Los enlaces usan `next/link`; los externos usan `<a>` con `rel`.
- El menú se construye desde `PublicMenu.tree`; si falta, `lib/navigation.ts` entrega la IA canónica.
- El footer lee settings y oculta campos vacíos.
- Los logos se sirven desde `public/assets`; el logo PNG usa `next/image`.

### 2.7 SEO y datos estructurados

Archivos:

- `apps/web/src/lib/seo/metadata.ts`
- `apps/web/src/lib/seo/json-ld.ts`
- `apps/web/src/lib/seo/site.ts`
- `apps/web/src/components/seo/json-ld.tsx`

- `buildMetadata` construye título, descripción, canónica, Open Graph y Twitter.
- `JsonLd` serializa con `JSON.stringify` y reemplaza `<` por `\u003c`.
- `organizationJsonLd`, `websiteJsonLd`, `breadcrumbJsonLd` y `newsArticleJsonLd` usan datos de settings y del contenido.
- `app/sitemap.ts` consulta `GET /sitemap` y añade rutas estáticas y las 10 secciones de Transparencia.
- `app/robots.ts` bloquea `/gestion`, `/api`, `/bff`, `/buscar` y permite el resto.

### 2.8 Utilidades de presentación

Archivos:

- `apps/web/src/lib/dates.ts`: `formatDate`, `formatDateTime`, `formatDateRange`.
- `apps/web/src/lib/format.ts`: `formatCurrency`, `formatFileSize`, `truncate`.
- `apps/web/src/lib/media.ts`: `mediaUrl`, `thumbnailUrl`, `isExternalUrl`.
- `apps/web/src/components/content/rich-text.tsx`: HTML saneado con clase `rich-text`.
- `apps/web/src/components/content/media-image.tsx`: imagen con dimensiones, `loading`, `unoptimized` para API y alternativa obligatoria.
- `apps/web/src/components/content/published-date.tsx`: fecha visible con `<time datetime>`.
- `apps/web/src/components/content/content-type-badge.tsx`: tipo legible por humanos.

### 2.9 Estados de carga, vacío y error

- La carga se maneja por región con `Suspense`, esqueletos y `aria-busy`; no se usa un `loading.tsx` global para no perder el estado HTTP 404 en páginas inexistentes.
- Cada feature puede añadir `loading.tsx` en segmentos que no resuelvan 404.
- `app/(public)/error.tsx` es Client Component y ofrece `reset()`.
- `app/global-error.tsx` reemplaza el layout raíz con un mensaje mínimo.
- `app/(public)/not-found.tsx` y `app/not-found.tsx` usan `PublicShell`.
- `EmptyState` y `ErrorState` existentes se reutilizan con mensajes específicos.
- Los errores de una región no derriban la página: `Promise.allSettled` en la portada y bloques independientes.

### 2.10 Navegación estructural de respaldo

`apps/web/src/lib/navigation.ts` define la IA canónica de `Sitio Web.md`:

```ts
export const MAIN_NAVIGATION = [
  { label: 'Institucional', href: '/institucional' },
  { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
  { label: 'Transparencia', href: '/transparencia' },
  { label: 'Atención y Servicios', href: '/atencion-y-servicios' },
  { label: 'Participa', href: '/participa' },
] as const
```

- Se usa solo si la API no entrega menús.
- No contiene contenido editorial ni datos de contacto.
- Registra un `console.warn` en desarrollo.

### 2.11 Assets

- Copiar `.specs/fase-0/T0.3-identidad/assets/govco/*` a `apps/web/public/assets/govco/`.
- Copiar `.specs/fase-0/T0.3-identidad/assets/marca-colombia/*` a `apps/web/public/assets/marca-colombia/`.
- Copiar `.specs/fase-0/T0.3-identidad/assets/cpgmae/*` a `apps/web/public/assets/cpgmae/`.
- Usar el logo PNG mientras no exista vector.
- Añadir textos alternativos institucionales.

## 3. Ajustes Mínimos de API

Estos ajustes no cambian el modelo de datos y se implementan antes de las páginas que los consumen. Requieren contratos, pruebas y regeneración de OpenAPI.

### 3.1 Settings de contacto

Archivos:

- `packages/contracts/src/content/settings.ts`
- `apps/api/src/db/seed/catalogs/settings.ts`
- `apps/api/src/db/seed/catalogs/catalogs.test.ts`

Nuevas claves:

```ts
'site.contact.phoneSecondary': z.string().trim().max(50),
'site.contact.judicialEmail': z.union([z.literal(''), z.email()]),
'site.contact.schedule': z.string().trim().max(200),
'site.contact.corruptionLine': z.string().trim().max(100),
```

- Seeds vacíos; la entidad los completa en el panel.
- El footer omite valores vacíos.
- No se requiere migración; `settings` es clave-valor.

### 3.2 Resolución pública de redirecciones

Archivos:

- `packages/contracts/src/content/redirects.ts`
- `apps/api/src/modules/redirects/redirects.routes.ts`
- `apps/api/src/modules/redirects/redirects.controller.ts`
- `apps/api/src/modules/redirects/redirects.service.ts`
- `apps/api/src/modules/redirects/redirects.repository.ts`
- `apps/api/src/http/api-router.ts`

Contrato:

```ts
export const publicRedirectQuerySchema = z.object({
  path: redirectSourceSchema,
}).strict()

export const publicRedirectSchema = z.object({
  fromPath: z.string().min(1),
  toPath: z.string().min(1),
  statusCode: redirectStatusCodeSchema,
})

export const publicRedirectResponseSchema = createItemEnvelopeSchema(publicRedirectSchema)
```

- Ruta: `GET /api/v1/redirects/resolve?path=/ruta`.
- Devuelve `404` si no hay redirección activa.
- Solo consulta filas con `deleted_at` nulo.
- Normaliza la ruta de entrada igual que el servicio administrativo.
- No expone el identificador ni el motivo.

### 3.3 Listado público de proyectos normativos

Archivos:

- `packages/contracts/src/mission/norms.ts`
- `apps/api/src/modules/norms/norms.routes.ts`
- `apps/api/src/modules/norms/norms.controller.ts`
- `apps/api/src/modules/norms/norms.service.ts`
- `apps/api/src/modules/norms/norms.repository.ts`

Contrato:

```ts
export const publicNormProjectSummarySchema = z.object({
  id: uuidSchema,
  normId: uuidSchema.nullable(),
  normSlug: z.string().nullable(),
  normTitle: z.string().nullable(),
  title: z.string().nullable(),
  body: z.string(),
  commentPeriodStart: dateOnlySchema.nullable(),
  commentPeriodEnd: dateOnlySchema.nullable(),
  isOpen: z.boolean(),
})

export const publicNormProjectListResponseSchema =
  createListEnvelopeSchema(publicNormProjectSummarySchema)
```

- Ruta: `GET /api/v1/norm-comments`.
- Devuelve proyectos `proyecto_normativo` no eliminados y no rechazados.
- `isOpen` se calcula con la fecha actual y el periodo.
- El detalle de la norma sigue usando `GET /api/v1/norms/:slug/comments`.

### 3.4 Sitemap

Archivos:

- `packages/contracts/src/content/sitemap.ts`
- `packages/contracts/src/content/index.ts`
- `apps/api/src/modules/sitemap/sitemap.routes.ts`
- `apps/api/src/modules/sitemap/sitemap.controller.ts`
- `apps/api/src/modules/sitemap/sitemap.service.ts`
- `apps/api/src/modules/sitemap/sitemap.repository.ts`
- `apps/api/src/http/api-router.ts`

Contrato:

```ts
export const sitemapEntrySchema = z.object({
  loc: z.string().min(1),
  lastmod: isoDateTimeSchema.nullable(),
})

export const sitemapDataSchema = z.object({
  urls: z.array(sitemapEntrySchema),
})

export const sitemapResponseSchema = createItemEnvelopeSchema(sitemapDataSchema)
```

- Ruta: `GET /api/v1/sitemap`.
- Fuente: `search_documents` con `published_at` nulo o menor o igual a la fecha actual.
- Agrupa por URL y toma el `updated_at` máximo.
- Excluye tipos sin página pública.
- El frontend añade rutas estáticas y secciones de Transparencia.

### 3.5 Metadatos públicos de media

Archivos:

- `packages/contracts/src/media/index.ts`
- `apps/api/src/modules/media/media.routes.ts`
- `apps/api/src/modules/media/media.controller.ts`
- `apps/api/src/modules/media/media.service.ts`

Contrato:

```ts
export const publicMediaMetaSchema = z.object({
  id: uuidSchema,
  mimeType: z.string().min(1),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  altText: z.string().nullable(),
  caption: z.string().nullable(),
  credit: z.string().nullable(),
})

export const publicMediaMetaResponseSchema = createItemEnvelopeSchema(publicMediaMetaSchema)
```

- Ruta: `GET /api/v1/media/:id/meta`.
- Solo medios públicos; `404` para privados o inexistentes.
- La descarga binaria existente no cambia.

### 3.6 Versiones públicas de documentos

Archivos:

- `packages/contracts/src/content/documents.ts`
- `apps/api/src/modules/documents/documents.routes.ts`
- `apps/api/src/modules/documents/documents.controller.ts`
- `apps/api/src/modules/documents/documents.service.ts`

Contrato:

```ts
export const publicDocumentVersionSchema = z.object({
  id: uuidSchema,
  version: z.number().int().positive(),
  publishedAt: isoDateTimeSchema,
  notes: z.string().nullable(),
  mediaOriginalName: z.string().nullable(),
})

export const publicDocumentVersionListResponseSchema =
  createListEnvelopeSchema(publicDocumentVersionSchema)
```

- Ruta: `GET /api/v1/documents/:slug/versions`.
- Devuelve versiones publicadas del documento; no expone rutas internas.
- La descarga sigue siendo `GET /api/v1/documents/:slug/versions/:version/download`.

### 3.7 Verificación de API

- Añadir pruebas unitarias de contratos y servicios.
- Añadir pruebas de integración de las rutas nuevas.
- Ejecutar `pnpm openapi:generate` y `pnpm openapi:check`.
- Actualizar `apps/api/src/app.test.ts` si cambia el número de rutas.
- No se crean migraciones.

## 4. Tareas Técnicas por Tarea

<a id="t41"></a>

### 4.1 T4.1 — Layout GOV.CO y navegación accesible

**Archivos**

- `apps/web/src/app/(public)/layout.tsx`
- `apps/web/src/components/layout/*`
- `apps/web/src/features/layout/api.ts`
- `apps/web/src/lib/navigation.ts`
- `apps/web/public/assets/*`

**Endpoints**

- `GET /api/v1/menus/header`
- `GET /api/v1/menus/footer`
- `GET /api/v1/settings/public`

**Reglas**

- Fetch en paralelo con `Promise.allSettled`.
- Si un menú falla, usar el respaldo estructural solo para ese menú.
- El footer usa `SETTING_VALUE_SCHEMAS` para validar cada valor.
- No se renderizan enlaces vacíos.
- El buscador del header usa `action="/buscar"` y `method="get"`.

**Tareas atómicas**

- [ ] Copiar assets y crear `public/assets` con textos alternativos.
- [ ] Crear `features/layout/api.ts` con `getHeaderMenu`, `getFooterMenu` y `getPublicSettings`.
- [ ] Crear `GovCoBar`, `SiteHeader`, `MainNav`, `MobileNav`, `SkipLink`, `Breadcrumbs`, `SiteFooter` y `PublicShell`.
- [ ] Crear `(public)/layout.tsx` con landmarks, skip link y providers necesarios.
- [ ] Implementar desplegables con `aria-expanded`, `aria-controls`, Escape y foco.
- [ ] Implementar menú móvil con bloqueo de scroll y retorno de foco.
- [ ] Marcar ruta activa con `usePathname`.
- [ ] Añadir pruebas de componente y axe.
- [ ] Añadir E2E de teclado en escritorio y móvil.

**Pruebas mínimas**

- Unitarias: construcción de árbol de menú y respaldo.
- Componentes: `MainNav`, `MobileNav`, `SiteFooter`, `Breadcrumbs`.
- Axe: layout completo con menú cerrado y abierto.
- E2E: abrir/cerrar submenú con Enter/Escape; abrir menú móvil y recorrer enlaces.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.1-01 a 06 | `GovCoBar`, `SiteHeader`, `MainNav`, `SiteFooter`, `usePathname` |
| RF-T4.1-07 a 10 | `Breadcrumbs`, `lib/navigation.ts`, `features/layout/api.ts` |
| RF-T4.1-11 a 15 | `MainNav`, `MobileNav` |
| RF-T4.1-16 a 20 | `MobileNav`, `SiteFooter`, `not-found.tsx` |

<a id="t42"></a>

### 4.2 T4.2 — Cliente API, sesión y guardas

**Archivos**

- `apps/web/src/lib/api/*`
- `apps/web/src/lib/auth/*`
- `apps/web/src/app/(admin)/gestion/layout.tsx`
- `apps/web/src/app/(admin)/gestion/page.tsx`

**Endpoints**

- `GET /api/v1/auth/me`

**Reglas**

- `createServerApi` usa `API_INTERNAL_URL`.
- `createBrowserApi` usa `/api/v1`.
- La cookie se reenvía solo en el servidor.
- La sesión se valida en el layout administrativo.
- `mfaRequired` y `mustChangePassword` bloquean el acceso.
- Un fallo de red en la guarda falla cerrado.

**Tareas atómicas**

- [ ] Implementar `lib/env.ts`.
- [ ] Implementar `lib/api/cache.ts`, `server.ts`, `client.ts` y `errors.ts`.
- [ ] Implementar `getAdminSession` y `requireAdminSession`.
- [ ] Crear `gestion/layout.tsx` y el marcador `gestion/page.tsx`.
- [ ] Añadir pruebas de reenvío de cookie, 401/403 y MFA pendiente.
- [ ] Añadir prueba de que `/gestion` no renderiza contenido sin sesión.

**Pruebas mínimas**

- Unitarias: `resolveBaseUrl`, `mapApiError`, `getAdminSession`.
- Componentes: guarda con sesión simulada.
- E2E: `/gestion` sin sesión redirige al inicio.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.2-01 a 07 | `lib/api`, `lib/auth` |
| RF-T4.2-08 a 10 | `gestion/layout.tsx`, `requireAdminSession` |
| RF-T4.2-11 a 15 | `requireAdminSession`, `mapApiError` |

<a id="t43"></a>

### 4.3 T4.3 — BFF de revalidación y manejo de errores

**Archivos**

- `apps/web/src/app/bff/revalidate/route.ts`
- `apps/web/src/lib/api/revalidation.ts`
- `apps/web/src/app/(public)/error.tsx`
- `apps/web/src/app/(public)/loading.tsx`
- `apps/web/src/app/global-error.tsx`
- `apps/web/src/app/not-found.tsx`
- `apps/web/src/app/(public)/not-found.tsx`
- `apps/web/src/components/content/error-region.tsx`

**Reglas**

- Secreto en `x-revalidate-secret`.
- Comparación de tiempo constante.
- Rutas internas únicamente.
- Revalidar tag global y sitemap.
- Errores de región con reintento.
- No mostrar trazas.

**Tareas atómicas**

- [ ] Crear el esquema de revalidación.
- [ ] Implementar el route handler.
- [ ] Crear `error-region.tsx`.
- [ ] Crear `error.tsx`, `global-error.tsx`, `not-found.tsx` y los esqueletos por región.
- [ ] Añadir pruebas del route handler (401, 422, 200, 405).
- [ ] Añadir pruebas de error boundary con `reset`.

**Pruebas mínimas**

- Unitarias: validación de rutas y secreto.
- Integración: route handler con `revalidatePath` mockeado.
- Componentes: error region con reintento.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.3-01 a 10 | `bff/revalidate/route.ts`, `revalidation.ts`, estados de región |
| RF-T4.3-11 a 18 | route handler, `error-region.tsx` |

<a id="t44"></a>

### 4.4 T4.4 — Páginas base, políticas, mapa del sitio y errores

**Archivos**

- `apps/web/src/app/(public)/politicas/*`
- `apps/web/src/app/(public)/mapa-del-sitio/page.tsx`
- `apps/web/src/features/documents/api.ts`
- `apps/web/src/features/transparency/api.ts`

**Endpoints**

- `GET /api/v1/pages/:slug`
- `GET /api/v1/transparency`

**Reglas**

- Slugs de políticas: `terminos-y-condiciones`, `politica-de-privacidad`, `derechos-de-autor`, `accesibilidad`.
- Si la página no existe, estado vacío con contacto.
- El mapa del sitio agrupa rutas estructurales y las 10 secciones.
- 404 y 500 usan `PublicShell`.

**Tareas atómicas**

- [ ] Crear el componente de página de política reutilizable.
- [ ] Crear las cuatro rutas de políticas.
- [ ] Crear el mapa del sitio.
- [ ] Crear 404 y 500.
- [ ] Añadir pruebas de cada política y del mapa.
- [ ] Añadir E2E de 404.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.4-01 a 09 | rutas de políticas, mapa, 404/500 |
| RF-T4.4-10 a 15 | not-found, mapa, estados de error |

<a id="t45"></a>

### 4.5 T4.5 — SEO, sitemap y JSON-LD

**Archivos**

- `apps/web/src/app/sitemap.ts`
- `apps/web/src/app/robots.ts`
- `apps/web/src/lib/seo/*`
- `apps/web/src/components/seo/json-ld.tsx`

**Endpoints**

- `GET /api/v1/sitemap`
- `GET /api/v1/settings/public`

**Reglas**

- Canónicas absolutas con `SITE_URL`.
- `sitemap.ts` añade rutas estáticas y secciones.
- `robots.ts` bloquea panel, API, BFF y búsqueda.
- `Organization` y `WebSite` en portada.
- `BreadcrumbList` en internas.
- `NewsArticle` en noticias.
- JSON-LD escapado.

**Tareas atómicas**

- [ ] Implementar `buildMetadata`.
- [ ] Implementar helpers JSON-LD.
- [ ] Implementar `sitemap.ts` y `robots.ts`.
- [ ] Añadir metadatos a cada ruta.
- [ ] Añadir pruebas de canónicas, sitemap, robots y JSON-LD.
- [ ] Verificar con validador de datos estructurados.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.5-01 a 10 | `lib/seo`, `sitemap.ts`, `robots.ts`, `JsonLd` |
| RF-T4.5-11 a 16 | revalidación, fallback de descripción, errores |

<a id="t46"></a>

### 4.6 T4.6 — Portada

**Archivos**

- `apps/web/src/app/(public)/page.tsx`
- `apps/web/src/features/home/*`
- `apps/web/src/components/content/*`

**Endpoints**

- `GET /api/v1/news?pageSize=3`
- `GET /api/v1/projects?pageSize=3`
- `GET /api/v1/contracts?contractType=convenio&pageSize=3`
- `GET /api/v1/datasets?pageSize=3`
- `GET /api/v1/events?period=upcoming&pageSize=4`
- `GET /api/v1/transparency`

**Reglas**

- `Promise.allSettled` por bloque.
- Cada bloque tiene su estado vacío y de error.
- No hay carrusel ni ticker.
- La noticia destacada se usa si existe.

**Tareas atómicas**

- [ ] Crear `features/home/api.ts`.
- [ ] Crear `Hero`, `QuickLinks`, `NewsBlock`, `ProjectsBlock`, `DatasetsBlock` y `EventsBlock`.
- [ ] Componer la portada.
- [ ] Añadir pruebas de bloques y portada.
- [ ] Añadir axe de portada.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.6-01 a 13 | `page.tsx`, bloques de home |
| RF-T4.6-14 a 15 | `Promise.allSettled`, `MediaImage` |

<a id="t47"></a>

### 4.7 T4.7 — Institucional y galería

**Archivos**

- `apps/web/src/app/(public)/institucional/*`
- `apps/web/src/app/(public)/galeria/*`
- `apps/web/src/features/institutional/*`

**Endpoints**

- `GET /api/v1/pages/:slug`
- `GET /api/v1/documents?documentType=cartilla`
- `GET /api/v1/documents?documentType=presentacion`
- `GET /api/v1/documents?documentType=plegable`
- `GET /api/v1/galleries`
- `GET /api/v1/galleries/:slug`

**Reglas**

- Slugs institucionales: `quienes-somos`, `mision-vision`, `objetivos`, `mipg`.
- Estructura orgánica redirige a `/transparencia/info-entidad`.
- Publicaciones agrupadas por tipo; si un tipo no tiene datos, se omite o muestra vacío.
- Álbum con `figure`, `figcaption` y `alt`.
- Sin lightbox en esta fase; la imagen enlaza al archivo original cuando se requiera.

**Tareas atómicas**

- [ ] Crear rutas institucionales.
- [ ] Crear landing de galería, publicaciones y fotografías.
- [ ] Crear detalle de álbum.
- [ ] Añadir pruebas y axe.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.7-01 a 08 | rutas, páginas y galerías |
| RF-T4.7-09 a 14 | condicional de vista ampliada, 404 y vacíos |

<a id="t48"></a>

### 4.8 T4.8 — Transparencia y sus 10 secciones

**Archivos**

- `apps/web/src/app/(public)/transparencia/page.tsx`
- `apps/web/src/app/(public)/transparencia/[code]/page.tsx`
- `apps/web/src/features/transparency/*`

**Endpoints**

- `GET /api/v1/transparency`
- `GET /api/v1/transparency/:code`
- `GET /api/v1/pages/:slug` como fallback de página

**Reglas**

- Códigos de sección: `info-entidad`, `normatividad`, `contratacion`, `planeacion`, `tramites`, `participa`, `datos-abiertos`, `grupos-interes`, `obligacion-reporte`, `tributaria`.
- Los códigos de sección están reservados; una página con slug igual a un código no se publica bajo `/transparencia`.
- `[code]` resuelve sección; si no existe, resuelve página por slug y compara `page.url`.
- Orden descendente por `contentPublishedAt`.
- Sección no aplicable muestra justificación.
- Enlace de búsqueda con `section`.

**Tareas atómicas**

- [ ] Crear landing.
- [ ] Crear detalle con resolución sección/página.
- [ ] Crear tarjeta de sección y lista de ítems.
- [ ] Añadir pruebas de los 10 códigos y de una página de Transparencia.
- [ ] Añadir axe de landing y detalle.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.8-01 a 10 | landing, detalle, tarjetas, orden |
| RF-T4.8-11 a 16 | búsqueda, 404, estados |

<a id="t49"></a>

### 4.9 T4.9 — Normatividad y contratación

**Archivos**

- `apps/web/src/app/(public)/normatividad/*`
- `apps/web/src/app/(public)/contratacion/*`
- `apps/web/src/features/norms/*`
- `apps/web/src/features/contracts/*`

**Endpoints**

- `GET /api/v1/norms`
- `GET /api/v1/norms/:slug`
- `GET /api/v1/norms/:slug/comments`
- `GET /api/v1/norm-comments`
- `POST /api/v1/norm-comments`
- `GET /api/v1/contracts`
- `GET /api/v1/contracts/:slug`

**Reglas**

- Filtros de normas y contratos en URL.
- Comentario solo con periodo abierto.
- CSRF antes del comentario.
- Comentarios aprobados visibles.
- SECOP y documentos contractuales enlazados.
- Manuales y cuantías como páginas o documentos.

**Tareas atómicas**

- [ ] Crear listados y filtros.
- [ ] Crear detalle de norma con proyecto y comentarios.
- [ ] Crear formulario de comentario con CSRF.
- [ ] Crear listado y detalle de contratos.
- [ ] Añadir pruebas de filtros, comentario y documentos.
- [ ] Añadir axe de formulario y tablas.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.9-01 a 11 | listados, detalles, filtros |
| RF-T4.9-12 a 18 | formulario, periodos, errores |

<a id="t410"></a>

### 4.10 T4.10 — Planeación, presupuesto, informes y datos abiertos

**Archivos**

- `apps/web/src/app/(public)/planes-y-proyectos/*`
- `apps/web/src/app/(public)/presupuesto/*`
- `apps/web/src/app/(public)/datos-abiertos/*`
- `apps/web/src/features/planning/*`

**Endpoints**

- `GET /api/v1/plans`
- `GET /api/v1/plans/:slug`
- `GET /api/v1/budgets`
- `GET /api/v1/budgets/:year`
- `GET /api/v1/reports`
- `GET /api/v1/reports/:slug`
- `GET /api/v1/projects`
- `GET /api/v1/projects/:slug`
- `GET /api/v1/datasets`
- `GET /api/v1/datasets/:slug`

**Reglas**

- Tablas con `caption`, `th` y `scope`.
- Valores monetarios en COP.
- Descargas con tipo y tamaño.
- Dataset con recursos y enlace a datos.gov.co.
- `[slug]` de datos abiertos resuelve dataset o página.

**Tareas atómicas**

- [ ] Crear landing de Planeación y Proyectos.
- [ ] Crear listados y detalles de planes, informes y proyectos.
- [ ] Crear listado y detalle de presupuesto.
- [ ] Crear listado y detalle de datasets.
- [ ] Añadir pruebas y axe de tablas.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.10-01 a 12 | rutas, listados, tablas, filtros |
| RF-T4.10-13 a 17 | descargas, vacíos, errores |

<a id="t411"></a>

### 4.11 T4.11 — Documentos y buscador

**Archivos**

- `apps/web/src/app/(public)/documentos/[slug]/page.tsx`
- `apps/web/src/app/(public)/buscar/page.tsx`
- `apps/web/src/features/documents/*`
- `apps/web/src/features/search/*`

**Endpoints**

- `GET /api/v1/documents/:slug`
- `GET /api/v1/documents/:slug/versions`
- `GET /api/v1/documents/:slug/download`
- `GET /api/v1/documents/:slug/versions/:version/download`
- `GET /api/v1/search`

**Reglas**

- Detalle con metadatos y versiones.
- Descarga del archivo actual y de versiones.
- Búsqueda con `searchQuerySchema`.
- Estado inicial sin llamada.
- Filtros en URL.
- Facetas y tabs por tipo.
- Resultados con `aria-live`.

**Tareas atómicas**

- [ ] Crear detalle de documento.
- [ ] Crear formulario y filtros de búsqueda.
- [ ] Crear resultados, facetas y paginación.
- [ ] Añadir pruebas de validación de búsqueda y estados.
- [ ] Añadir axe de búsqueda.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.11-01 a 12 | detalle, búsqueda, facetas |
| RF-T4.11-13 a 20 | eventos, estados, errores |

<a id="t412"></a>

### 4.12 T4.12 — Noticias

**Archivos**

- `apps/web/src/app/(public)/noticias/*`
- `apps/web/src/features/news/*`

**Endpoints**

- `GET /api/v1/news`
- `GET /api/v1/news/:slug`
- `GET /api/v1/news/categories`
- `GET /api/v1/news/tags`
- `GET /api/v1/news/rss.xml`
- `GET /api/v1/media/:id/meta`

**Reglas**

- Listado y detalle.
- Categorías y etiquetas por slug.
- RSS proxy con `Content-Type` correcto.
- JSON-LD `NewsArticle`.
- Alt desde metadatos o título.
- Programadas excluidas.

**Tareas atómicas**

- [ ] Crear listado, detalle, categoría y etiqueta.
- [ ] Crear route handler de RSS.
- [ ] Crear tarjeta de noticia y galería de imágenes.
- [ ] Añadir pruebas y axe.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.12-01 a 09 | rutas y componentes |
| RF-T4.12-10 a 15 | filtros, programadas, errores |

<a id="t413"></a>

### 4.13 T4.13 — Atención y Servicios + Participa

**Archivos**

- `apps/web/src/app/(public)/atencion-y-servicios/*`
- `apps/web/src/app/(public)/participa/*`
- `apps/web/src/features/services/*`
- `apps/web/src/features/participation/*`
- `apps/web/src/components/content/accordion.tsx`

**Endpoints**

- `GET /api/v1/settings/public`
- `GET /api/v1/pages/:slug`
- `GET /api/v1/faqs`
- `GET /api/v1/events`
- `GET /api/v1/reports`
- `GET /api/v1/transparency/tramites`

**Reglas**

- Canales desde settings.
- Citas con eventos próximos y contacto.
- FAQ con acordeón accesible.
- Portafolio y trámites desde páginas o documentos.
- Participa con páginas, eventos e informes.
- Sin tablas nuevas.

**Tareas atómicas**

- [ ] Crear landing de Atención.
- [ ] Crear canales, citas, preguntas frecuentes, portafolio y trámites.
- [ ] Crear landing de Participa y sus subpáginas.
- [ ] Crear acordeón accesible.
- [ ] Añadir pruebas y axe.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.13-01 a 11 | rutas y fuentes CMS |
| RF-T4.13-12 a 17 | acordeón, externos, vacíos, errores |

<a id="t414"></a>

### 4.14 T4.14 — PQRSD formulario y seguimiento

**Archivos**

- `apps/web/src/app/(public)/pqrsd/page.tsx`
- `apps/web/src/app/(public)/pqrsd/consulta/page.tsx`
- `apps/web/src/features/pqrsd/*`
- `apps/web/src/lib/api/csrf.ts`
- `packages/api-client/src/request.ts`
- `packages/api-client/src/client.ts`

**Endpoints**

- `GET /api/v1/security/csrf`
- `POST /api/v1/pqrsd`
- `GET /api/v1/pqrsd/:radicado?code=...`
- `GET /api/v1/pqrsd/:radicado/attachments/:attachmentId?code=...`

**Reglas**

- `pqrsdSubmissionSchema` valida texto.
- Archivos: máximo 3, 10 MB, tipos permitidos por la API.
- Honeypot oculto y tiempo mínimo de 3 segundos.
- CSRF antes del envío.
- Receipt con radicado, código, fecha límite y estado.
- Consulta sin código en la barra de direcciones.
- Mensaje genérico para no encontrado.

**Tareas atómicas**

- [ ] Añadir `postForm` a `api-client` con pruebas.
- [ ] Crear `getCsrfToken` y `submitPqrsd`.
- [ ] Crear formulario, campo de archivos y resumen de errores.
- [ ] Crear panel de acuse.
- [ ] Crear consulta y línea de tiempo.
- [ ] Añadir pruebas de validación, archivos y CSRF.
- [ ] Añadir axe y E2E de radicación.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.14-01 a 15 | formulario, validaciones, CSRF |
| RF-T4.14-16 a 26 | eventos, estados, errores, consulta |

<a id="t415"></a>

### 4.15 T4.15 — Redirecciones 301 y validación de enlaces

**Archivos**

- `apps/web/src/middleware.ts`
- `apps/web/src/app/(public)/[...slug]/page.tsx`
- `apps/web/src/app/(public)/error-servicio/page.tsx`
- `apps/web/src/lib/routes.ts`
- `scripts/check-links.mjs`
- `package.json`

**Endpoints**

- `GET /api/v1/redirects/resolve?path=...`
- `GET /api/v1/sitemap`
- `GET /api/v1/pages/:slug`

**Reglas**

- Middleware resuelve redirecciones con caché en memoria de 5 minutos.
- Códigos 301, 302 y 308 exactos.
- Preserva el query string en el destino.
- Cuenta los saltos con la cookie `cpgmae.redirect-count` y corta en cinco.
- El matcher excluye `_next`, `api`, `bff`, `gestion`, `sitemap.xml`, `robots.txt`, `favicon.ico`, assets y `/error-servicio`.
- Catch-all resuelve páginas canónicas y 404.
- Si el servicio de redirecciones falla, el middleware falla abierto y deja el 404 al catch-all; `/error-servicio` queda como página de respaldo.
- Script de enlaces con `SITE_URL`.

**Tareas atómicas**

- [ ] Implementar middleware y caché de redirecciones.
- [ ] Implementar catch-all de páginas.
- [ ] Implementar página de error de servicio.
- [ ] Implementar `scripts/check-links.mjs` y `pnpm check:links`.
- [ ] Añadir pruebas de 301, 302, 308, ciclo, fallo y 404.
- [ ] Añadir E2E de redirección y enlace roto.

**Cobertura EARS**

| Requisito | Implementación |
| :--- | :--- |
| RF-T4.15-01 a 09 | middleware, catch-all, sitemap |
| RF-T4.15-10 a 15 | eventos, errores, verificador |

## 5. Matriz de Cobertura EARS

| Bloque | Requisitos | Implementación principal | Pruebas |
| :--- | :--- | :--- | :--- |
| Global | RF-4.00-01 a 15 | layout, utilidades, componentes | unitarias, axe, E2E |
| T4.1 | RF-T4.1-01 a 20 | layout y navegación | componentes, teclado, axe |
| T4.2 | RF-T4.2-01 a 15 | cliente servidor y guardas | unitarias, E2E |
| T4.3 | RF-T4.3-01 a 18 | BFF y estados de error | route handler, componentes |
| T4.4 | RF-T4.4-01 a 15 | políticas, mapa, 404/500 | componentes, E2E |
| T4.5 | RF-T4.5-01 a 16 | SEO, sitemap, JSON-LD | unitarias, validador |
| T4.6 | RF-T4.6-01 a 15 | portada y bloques | componentes, axe |
| T4.7 | RF-T4.7-01 a 14 | institucional y galería | componentes, axe |
| T4.8 | RF-T4.8-01 a 16 | Transparencia | componentes, axe |
| T4.9 | RF-T4.9-01 a 18 | normas y contratos | componentes, E2E |
| T4.10 | RF-T4.10-01 a 17 | planeación y datos abiertos | componentes, axe |
| T4.11 | RF-T4.11-01 a 20 | documentos y búsqueda | componentes, E2E |
| T4.12 | RF-T4.12-01 a 15 | noticias y RSS | componentes, E2E |
| T4.13 | RF-T4.13-01 a 17 | atención y participación | componentes, axe |
| T4.14 | RF-T4.14-01 a 26 | PQRSD | unitarias, E2E, axe |
| T4.15 | RF-T4.15-01 a 15 | redirecciones y enlaces | middleware, E2E, script |

## 6. Pruebas y Cobertura

### 6.1 Unitarias

- `lib/env`, `lib/api`, `lib/auth`, `lib/seo`, `lib/dates`, `lib/format`, `lib/media`.
- `features/*/api` con `fetch` mockeado.
- Esquemas de revalidación y de búsqueda.
- Resolución de páginas y redirecciones.
- `postForm` del cliente API.

### 6.2 Componentes

- Layout, menú, breadcrumbs, tarjetas, paginación, tabs, acordeón, tabla, formularios.
- Estados de carga, vacío, error y éxito.
- Mensajes y focos de error.

### 6.3 Accesibilidad

- `*.a11y.test.tsx` con `vitest-axe` para layout, menús, tarjetas, tablas, acordeón, búsqueda y PQRSD.
- Playwright + axe en rutas principales: `/`, `/transparencia`, `/transparencia/info-entidad`, `/noticias`, `/buscar`, `/pqrsd`, `/mapa-del-sitio`.
- Prueba manual de teclado, lector de pantalla y zoom 200/400 en las rutas anteriores.

### 6.4 Integración y contrato

- Pruebas de las rutas nuevas de API: settings, redirects resolve, norm-comments, sitemap, media meta y document versions.
- `pnpm openapi:check`.
- Validación de respuestas con los esquemas compartidos.

### 6.5 E2E

- Prerrequisitos: `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed:fixtures`.
- `playwright.config.ts` inicia API y web en paralelo.
- Flujos: navegación, menú móvil, búsqueda, noticias, Transparencia, descarga, PQRSD, consulta, 404 y redirección.
- Los fixtures deben incluir al menos una noticia, una página, un documento, una norma, un contrato, un plan, un presupuesto, un proyecto, un dataset, un evento, una galería y una FAQ.

### 6.6 Verificador de enlaces

- `scripts/check-links.mjs` descarga `sitemap.xml`, recorre las URLs y extrae `href` y `src`.
- Verifica enlaces internos con `HEAD` y, si falla, `GET`.
- Reporta origen, destino y estado.
- No se ejecuta en producción.

### 6.7 Comandos de validación

```bash
pnpm openapi:check
pnpm tokens:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:a11y
pnpm build
pnpm test:e2e
pnpm check:links
```

## 7. Riesgos y Mitigaciones

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| Los ajustes de API tocan la Fase 3 cerrada | Regresiones | Pruebas de contrato e integración, OpenAPI y revisión de rutas |
| Sin contenido real, la aceptación visual depende de fixtures | Retrabajo editorial | Estados vacíos y fixtures representativos; contenido es responsabilidad de la entidad |
| El middleware consulta la API en cada ruta nueva | Latencia | Caché en memoria con TTL y máximo de entradas |
| El sitemap crece con el contenido | Respuesta lenta | Endpoint dedicado y caché de 300 s |
| Las páginas de Transparencia pueden tener muchos ítems | Payload grande | Orden en servidor, paginación visual si el volumen lo exige |
| El logo vectorial no está disponible | Identidad incompleta | Usar PNG y documentar la deuda |
| El E2E requiere PostgreSQL y API | Pruebas no reproducibles | Documentar prerrequisitos y usar fixtures idempotentes |
| El verificador de enlaces es básico | Falsos negativos | Limitar a enlaces internos y reportar cobertura |
| La CSP con nonce no se implementa en esta fase | Deuda de seguridad | Se aborda en T7.2 |

## 8. Verificación

### 8.1 Verificación de documentación

- [ ] La spec y el plan tienen las anclas `#t41` a `#t415`.
- [ ] Cada requisito EARS tiene una fila en la matriz de cobertura.
- [ ] `TASKS.md` enlaza Spec y Plan en las 15 tareas.
- [ ] `prettier --check` pasa en los tres archivos.
- [ ] No se modificó el estado de las tareas.

### 8.2 Verificación de implementación

- [ ] `pnpm openapi:check` pasa con las rutas nuevas.
- [ ] `pnpm tokens:check` pasa.
- [ ] `pnpm lint` pasa en web y API.
- [ ] `pnpm typecheck` pasa en web y API.
- [ ] `pnpm test` pasa en web y API.
- [ ] `pnpm test:a11y` pasa.
- [ ] `pnpm build` pasa.
- [ ] `pnpm test:e2e` pasa con API y base de datos.
- [ ] `pnpm check:links` reporta cero enlaces internos rotos.
- [ ] Axe no reporta violaciones en las rutas principales.
- [ ] Lighthouse móvil cumple los umbrales de la spec.
- [ ] No hay `any`, secretos ni reglas de negocio en el frontend.
- [ ] Las redirecciones 301, 302 y 308 se verifican manualmente.

### 8.3 Evidencia

- Crear `.specs/fase-4/fase-4-validacion.md` al cerrar la fase con resultados de comandos, rutas verificadas, capturas y hallazgos.
- Registrar las brechas de API resueltas y los pendientes de contenido.

## 9. Dudas Abiertas

- [ ] [NECESITA ACLARACIÓN] Confirmar los slugs y textos definitivos de las páginas institucionales y de políticas.
- [ ] [NECESITA ACLARACIÓN] Confirmar los datos de contacto completos del footer.
- [ ] [NECESITA ACLARACIÓN] Confirmar los enlaces oficiales de SUIT, SECOP, datos.gov.co y citas.
- [ ] [NECESITA ACLARACIÓN] Confirmar el dominio público y la URL base.
- [ ] [NECESITA ACLARACIÓN] Confirmar si se requiere vista ampliada de imágenes en los álbumes.
- [ ] [NECESITA ACLARACIÓN] Confirmar el alcance del verificador de enlaces externos.
- [ ] [NECESITA ACLARACIÓN] Confirmar si la búsqueda debe quedar fuera de índices.
