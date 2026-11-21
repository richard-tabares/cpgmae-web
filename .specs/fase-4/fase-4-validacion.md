# Validación — Fase 4: Portal público

Fecha: 20/11/2026.
Alcance: T4.1 a T4.15 y ajustes mínimos de API.

## Comandos ejecutados

| Comando | Resultado |
| :--- | :--- |
| `pnpm tokens:check` | Tokens sincronizados. |
| `pnpm openapi:check` | OpenAPI coincide con el snapshot versionado. |
| `pnpm lint` | Sin errores en API, web, paquetes y E2E. |
| `pnpm typecheck` | Sin errores en los cinco paquetes. |
| `pnpm test` | 647 pruebas: 6 config, 96 contratos, 42 api-client, 395 API y 108 web. |
| `pnpm build` | API y web compilan; 48 rutas generadas. |
| `pnpm test:e2e` | 10 pruebas E2E en escritorio y móvil. |
| `pnpm test:a11y` | 17 pruebas de componentes y 14 pruebas axe E2E. |
| `pnpm check:links` | 61 páginas del sitemap y 76 enlaces internos; sin enlaces rotos. |
| `pnpm db:seed` | 16 configuraciones, 10 secciones de Transparencia y catálogos RBAC. |

## Verificación funcional

- Portada con noticias, proyectos, convenios, datasets y calendario.
- Navegación GOV.CO, menú de escritorio y móvil, migas y footer.
- 10 secciones de Transparencia con listados, fechas y justificación de la sección no aplicable.
- Normatividad, proyectos normativos, contratos, convenios, SECOP y documentos contractuales.
- Planes, presupuesto, informes, proyectos y datos abiertos.
- Documentos con versiones, checksum y descargas.
- Búsqueda con filtros, facetas, paginación y URL compartible.
- Noticias con categorías, etiquetas, RSS y JSON-LD.
- Atención, canales, citas, FAQ, portafolio, trámites y Participa.
- Formulario PQRSD con validación, adjuntos, CSRF, acuse y consulta por radicado/código.
- `sitemap.xml`, `robots.txt` y redirecciones resueltas por middleware.
- BFF de revalidación con secreto y validación de rutas.

## Verificación de API

- `GET /api/v1/redirects/resolve?path=` responde 404 cuando no hay redirección activa.
- `GET /api/v1/sitemap` excluye fragmentos y URLs externas.
- `GET /api/v1/norm-comments` lista proyectos normativos con norma y periodo.
- `GET /api/v1/media/:id/meta` expone metadatos públicos de medios.
- `GET /api/v1/documents/:slug/versions` expone versiones públicas.
- `GET /api/v1/settings/public` incluye los nuevos campos de contacto.
- Radicación PQRSD manual: `PQRSD-2026-000002`, consulta posterior exitosa.

## Observaciones

- El verificador de enlaces hace muchas solicitudes; para ejecutarlo contra la API local se usó `SECURITY_API_RATE_LIMIT_MAX=5000`. En un entorno real debe dimensionarse el límite o ejecutarse contra staging.
- El middleware falla abierto si el servicio de redirecciones no responde; el contenido desconocido termina en el 404 del catch-all.
- La portada y las páginas de detalle usan caché de 300 s y revalidación por evento.
- Los medios de los fixtures pueden ser privados; en producción deben publicarse desde el panel.
- Permanecen pendientes los contenidos legales definitivos, la línea anticorrupción, los enlaces oficiales de citas/trámites y el logo vectorial.
- No se creó commit ni se hizo push.
