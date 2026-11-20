# TASKS — Desarrollo del portal CPGMAE

> Backlog de desarrollo dividido por fases.
> Cada tarea es candidata a una especificación y un plan técnico.
> Regla: no se crea ninguna spec ni plan hasta que el usuario lo solicite explícitamente para una tarea concreta.
> Este archivo no reemplaza `Sitio Web.md` ni `.specs/constitution.md`.

## 1. Reglas de uso

- Una tarea debe ser suficientemente pequeña para caber en una spec y un plan.
- No se crean specs ni planes de forma automática.
- Cuando el usuario autorice una tarea, se crean su spec y su plan y se enlazan en la tabla.
- El estado de la tarea se actualiza en este archivo.
- Las dependencias se respetan antes de iniciar una tarea.
- Un cambio de alcance se refleja primero en `Sitio Web.md` y luego en este backlog.
- El despliegue, Dokploy, VPS, TLS, DNS, backups y monitoreo de infraestructura no forman parte de estas tareas.

## 2. Estados

| Estado | Significado |
| :--- | :--- |
| `Pendiente` | No iniciada. |
| `En curso` | En desarrollo. |
| `Bloqueada` | Espera una decisión, dependencia o contenido. |
| `Hecha` | Implementada y verificada. |

## 3. Specs y planes

- Spec: `pendiente de orden` hasta que el usuario la solicite.
- Plan: `pendiente de orden` hasta que el usuario lo solicite.
- Nomenclatura sugerida: `.specs/fase-N/TN.M-nombre.spec.md` y `.specs/fase-N/TN.M-nombre.plan.md`.
- Una tarea puede marcarse `No aplica` cuando sea puramente operativa o de discovery y no requiera spec/plan.

## 4. Resumen de fases

| Fase | Nombre | Objetivo | Tareas |
| :--- | :--- | :--- | :--- |
| 0 | Preparación | Confirmar alcance, inventario e identidad visual. | 3 |
| 1 | Fundaciones | Monorepo, contratos, diseño, entorno local y pruebas. | 5 |
| 2 | API base | Express, base de datos, autenticación, seguridad, jobs, archivos y OpenAPI. | 7 |
| 3 | Frontend base | Layout GOV.CO, navegación, sesión, SEO y páginas base. | 5 |
| 4 | Portal público | Inicio, Transparencia, documentos, noticias, servicios y participación. | 9 |
| 5 | Panel administrativo | CMS, medios, configuración, usuarios y reportes. | 6 |
| 6 | PQRSD | Radicación, seguimiento, bandeja, notificaciones y reportes. | 5 |
| 7 | Migración | Inventario, importación, documentos y redirecciones. | 4 |
| 8 | QA y cumplimiento | Accesibilidad, seguridad, rendimiento y Resolución 1519. | 5 |
| 9 | Entrega | Dockerfiles, variables, documentación y capacitación. | 4 |

## 5. Fases y tareas

### Fase 0 — Preparación

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T0.1 | Confirmar alcance, actores y criterios de aceptación | — | `Sitio Web.md` validado con la entidad | [T0.1-confirmar-alcance](./.specs/fase-0/T0.1-confirmar-alcance.spec.md) | No aplica | Hecha |
| T0.2 | Inventario del sitio legacy y fuentes de contenido | — | Inventario de URLs, páginas, noticias, medios, documentos, normatividad, convenios y galerías | [T0.2-inventario-legacy](./.specs/fase-0/T0.2-inventario-legacy.spec.md) | [T0.2-inventario-legacy](./.specs/fase-0/T0.2-inventario-legacy.plan.md) | Hecha |
| T0.3 | Identidad visual, tokens y convenciones de contenido | T0.1 | Paleta, tipografía, espaciado y guía editorial inicial | [T0.3-identidad-visual](./.specs/fase-0/T0.3-identidad-visual.spec.md) | [T0.3-identidad-visual](./.specs/fase-0/T0.3-identidad-visual.plan.md) | Hecha |

> Nota: T0.1 se cerró como `Hecha` por decisión del usuario del 17/11/2026, sin acta ni validación de la entidad.
> Nota: T0.2 se cerró como `Hecha` por decisión del usuario del 17/11/2026; evidencia en `.specs/fase-0/T0.2-inventario/`. Quedan 41 originales faltantes y los metadatos de normas son inferidos porque `bd_cpgmae` no está disponible.
> Nota: T0.3 se cerró como `Hecha` por decisión del usuario del 17/11/2026; evidencia en `.specs/fase-0/T0.3-identidad/`. Identidad versión 1.0.0 sin aprobación formal; logo vectorial y manual de marca pendientes.
> Nota: T0.2 excluye el inventario PQRSD por decisión del 17/11/2026; el histórico se aborda en la Fase 7.

**Cierre de fase:** alcance aprobado, inventario disponible y lineamientos visuales definidos.

### Fase 1 — Fundaciones

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T1.1 | Monorepo, tooling y CI | T0.3 | pnpm workspaces, Turborepo, TypeScript, ESLint, Prettier, Vitest, Playwright y validación local lista para CI | [T1.1-monorepo-tooling-ci](./.specs/fase-1/T1.1-monorepo-tooling-ci.spec.md) | [T1.1-monorepo-tooling-ci](./.specs/fase-1/T1.1-monorepo-tooling-ci.plan.md) | Hecha |
| T1.2 | Contratos compartidos y cliente API | T1.1 | `packages/contracts`, `packages/api-client`, esquemas comunes y errores tipados | [T1.2-contratos-cliente-api](./.specs/fase-1/T1.2-contratos-cliente-api.spec.md) | [T1.2-contratos-cliente-api](./.specs/fase-1/T1.2-contratos-cliente-api.plan.md) | Hecha |
| T1.3 | Sistema de diseño accesible | T0.3 y T1.1 | Tokens, componentes base y catálogo de estados accesibles | [T1.3-sistema-diseno-accesible](./.specs/fase-1/T1.3-sistema-diseno-accesible.spec.md) | [T1.3-sistema-diseno-accesible](./.specs/fase-1/T1.3-sistema-diseno-accesible.plan.md) | Hecha |
| T1.4 | Entorno local y PostgreSQL | T1.1 | Docker Compose de desarrollo, `.env.example` y scripts de arranque | [T1.4-entorno-local-postgresql](./.specs/fase-1/T1.4-entorno-local-postgresql.spec.md) | [T1.4-entorno-local-postgresql](./.specs/fase-1/T1.4-entorno-local-postgresql.plan.md) | Hecha |
| T1.5 | Estrategia de pruebas y calidad | T1.1 | Configuración de Vitest, Playwright, axe y convenciones de prueba | [T1.5-estrategia-pruebas-calidad](./.specs/fase-1/T1.5-estrategia-pruebas-calidad.spec.md) | [T1.5-estrategia-pruebas-calidad](./.specs/fase-1/T1.5-estrategia-pruebas-calidad.plan.md) | Hecha |

> Nota: T1.1 se cerró como `Hecha` el 18/11/2026 con validación local completa (lint, typecheck, test, build y E2E), sin workflows de CI y sin commit. Evidencia: [T1.1-validacion](./.specs/fase-1/T1.1-validacion.md).
> Nota: T1.2 se cerró como `Hecha` el 19/11/2026 con validación local completa (lint, typecheck, test, build y E2E), 46 pruebas de contratos y 41 del cliente, sin commit. Evidencia: [T1.2-validacion](./.specs/fase-1/T1.2-validacion.md).
> Nota: T1.3 se cerró como `Hecha` el 19/11/2026 con validación local completa (tokens:check, format, lint, typecheck, test, build y E2E), 93 pruebas web y verificación del catálogo en producción, sin commit. Evidencia: [T1.3-validacion](./.specs/fase-1/T1.3-validacion.md).
> Nota: T1.4 se cerró como `Hecha` el 19/11/2026 con PostgreSQL 18.7, arranque, salud, persistencia, reset y errores validados, sin commit. Evidencia: [T1.4-validacion](./.specs/fase-1/T1.4-validacion.md). La validación completa de `apps/web` quedó bloqueada por T1.3 en curso.
> Nota: T1.5 se cerró como `Hecha` el 19/11/2026 con cobertura global de 93.52 %, 187 pruebas, 17 pruebas axe de componentes y 4 E2E de accesibilidad, sin commit. Evidencia: [T1.5-validacion](./.specs/fase-1/T1.5-validacion.md).

**Cierre de fase:** pipeline verde, entorno local reproducible y contratos base disponibles.

### Fase 2 — API base

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T2.1 | Bootstrap Express, configuración, errores, logs y health | T1.1 y T1.2 | App Express, validación de entorno, request ID, manejo de errores y `/api/health` | [T2.1-bootstrap-express](./.specs/fase-2/T2.1-bootstrap-express.spec.md) | [T2.1-bootstrap-express](./.specs/fase-2/T2.1-bootstrap-express.plan.md) | Hecha |
| T2.2 | Drizzle, esquema, migraciones y seed | T2.1 y T1.4 | Esquema base, migración inicial, seed de roles y permisos | [T2.2-drizzle-esquema-migraciones-seed](./.specs/fase-2/T2.2-drizzle-esquema-migraciones-seed.spec.md) | [T2.2-drizzle-esquema-migraciones-seed](./.specs/fase-2/T2.2-drizzle-esquema-migraciones-seed.plan.md) | Hecha |
| T2.3 | Better Auth, RBAC y MFA | T2.2 | Autenticación, sesiones, roles, permisos, MFA y guardas | [T2.3-better-auth-rbac-mfa](./.specs/fase-2/T2.3-better-auth-rbac-mfa.spec.md) | [T2.3-better-auth-rbac-mfa](./.specs/fase-2/T2.3-better-auth-rbac-mfa.plan.md) | Hecha |
| T2.4 | Seguridad de API | T2.3 | helmet, rate limiting, CSRF, validación de origen y sanitización | Pendiente | Pendiente | Pendiente |
| T2.5 | pg-boss, worker y correo | T2.2 | Cola de trabajos, worker, servicio de correo y plantillas | Pendiente | Pendiente | Pendiente |
| T2.6 | Archivos, ClamAV y volumen | T2.1 | Carga con multer, validación, escaneo ClamAV y almacenamiento en `UPLOAD_DIR` | Pendiente | Pendiente | Pendiente |
| T2.7 | OpenAPI y documentación de API | T2.6 | Documento OpenAPI generado desde contratos, `/api/openapi.json` y pruebas de esquema | Pendiente | Pendiente | Pendiente |

> Nota: OpenAPI se trasladó de T2.1 a T2.7 por decisión del 19/11/2026. T2.1 queda limitada a bootstrap, configuración, errores, logs y health.
> Nota: T2.1 se cerró como `Hecha` el 19/11/2026 con validación local completa (`pnpm validate`, `pnpm test:a11y` y `format:check`), 35 pruebas de API, 233 pruebas totales y cobertura global de 94.83 %, sin commit. Evidencia: [T2.1-validacion](./.specs/fase-2/T2.1-validacion.md).
> Nota: T2.2 se cerró como `Hecha` el 19/11/2026 con PostgreSQL 18.7, migraciones, seed idempotente de un rol `admin` con `system:all`, 16 pruebas de integración, 258 pruebas totales y cobertura global de 95.39 %, sin commit. Evidencia: [T2.2-validacion](./.specs/fase-2/T2.2-validacion.md).
> Nota: T2.3 se cerró como `Hecha` el 19/11/2026 con Better Auth 1.7.26, MFA para `admin`, 24 pruebas de integración, 296 pruebas totales y cobertura global de 94.91 %, sin commit. Evidencia: [T2.3-validacion](./.specs/fase-2/T2.3-validacion.md).

**Cierre de fase:** API arranca, autentica, migra, procesa jobs, gestiona archivos de prueba y publica su documentación OpenAPI.

### Fase 3 — Frontend base

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T3.1 | Layout GOV.CO y navegación accesible | T1.3 | Top bar, header, footer, skip link, menú principal, menú móvil y breadcrumbs | Pendiente | Pendiente | Pendiente |
| T3.2 | Cliente API, sesión y guardas | T1.2 y T2.3 | Cliente tipado, helpers de sesión y protección de rutas administrativas | Pendiente | Pendiente | Pendiente |
| T3.3 | Revalidación y manejo de errores | T3.2 | BFF de revalidación, error boundaries, estados de carga y vacío | Pendiente | Pendiente | Pendiente |
| T3.4 | Páginas base, políticas y mapa del sitio | T3.1 y T3.3 | 404, 500, términos, privacidad, derechos de autor, accesibilidad y mapa del sitio | Pendiente | Pendiente | Pendiente |
| T3.5 | SEO, sitemap y JSON-LD | T3.1 | Metadatos, `sitemap.xml`, `robots.txt` y datos estructurados base | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** layout accesible, sesión operativa y páginas base publicables.

### Fase 4 — Portal público

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T4.1 | Home | T3.1, T3.2 y T3.3 | Hero, accesos rápidos, noticias, proyectos, datos abiertos y calendario | Pendiente | Pendiente | Pendiente |
| T4.2 | Institucional y galería | T4.1 | Quiénes somos, misión, visión, objetivos, MIPG y galería | Pendiente | Pendiente | Pendiente |
| T4.3 | Transparencia y sus 10 secciones | T4.1 y T2.2 | Landing, 10 secciones, listados cronológicos, fechas y fuente única | Pendiente | Pendiente | Pendiente |
| T4.4 | Normatividad y contratación | T4.3 | Normas, proyectos normativos, SECOP, convenios, manuales y cuantías | Pendiente | Pendiente | Pendiente |
| T4.5 | Planeación, presupuesto, informes y datos abiertos | T4.3 | Planes, presupuesto, informes, proyectos, datasets y enlace a datos.gov.co | Pendiente | Pendiente | Pendiente |
| T4.6 | Documentos y buscador | T2.6 y T4.3 | Descarga, detalle de documento, búsqueda full-text y filtros | Pendiente | Pendiente | Pendiente |
| T4.7 | Noticias | T4.1 | Listado, detalle, categorías, etiquetas, RSS y JSON-LD | Pendiente | Pendiente | Pendiente |
| T4.8 | Atención y Servicios + Participa | T4.1 | Canales, PQRSD, citas, preguntas frecuentes, portafolio, trámites y participación | Pendiente | Pendiente | Pendiente |
| T4.9 | Redirecciones y validación de enlaces | T4.3 y T4.7 | Mapa de redirecciones 301, verificador de enlaces y sincronización con sitemap | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** todas las rutas públicas navegables y las 10 secciones de Transparencia con contenido de prueba.

### Fase 5 — Panel administrativo

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T5.1 | Shell y dashboard | T3.1 y T2.3 | Layout administrativo, navegación y dashboard inicial | Pendiente | Pendiente | Pendiente |
| T5.2 | Páginas y noticias | T5.1, T4.3 y T4.7 | CRUD, flujo editorial, versiones y vista previa | Pendiente | Pendiente | Pendiente |
| T5.3 | Documentos y medios | T5.1, T2.6 y T4.6 | CRUD de documentos, versiones, biblioteca de medios y alt obligatorio | Pendiente | Pendiente | Pendiente |
| T5.4 | Menús, configuración y redirecciones | T5.1 | Gestión de menús, contacto, footer, políticas y redirecciones | Pendiente | Pendiente | Pendiente |
| T5.5 | Usuarios, roles y auditoría | T5.1 y T2.3 | CRUD de usuarios, roles, permisos y visor de auditoría | Pendiente | Pendiente | Pendiente |
| T5.6 | Reportes de cumplimiento | T5.2 y T5.3 | Dashboard de Transparencia, vencimientos, enlaces rotos y PQRSD | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** un editor puede publicar páginas, noticias y documentos sin intervención técnica.

### Fase 6 — PQRSD

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T6.1 | Modelo, contratos y radicación | T1.2 y T2.2 | Esquema PQRSD, generación de radicado, estados y plazos | Pendiente | Pendiente | Pendiente |
| T6.2 | API pública y seguimiento | T6.1 y T2.5 | Endpoints de radicación, acuse, correo y consulta de estado | Pendiente | Pendiente | Pendiente |
| T6.3 | Formulario y seguimiento frontend | T6.2 y T3.1 | Formulario accesible, adjuntos, estados y línea de tiempo | Pendiente | Pendiente | Pendiente |
| T6.4 | Bandeja administrativa y respuestas | T5.1 y T6.2 | Bandeja, asignación, respuesta, historial y control de plazos | Pendiente | Pendiente | Pendiente |
| T6.5 | Notificaciones, reportes y exportación | T6.4 y T2.5 | Correos, reportes trimestrales y exportación CSV | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** una PQRSD se radica, se acusa, se consulta y se responde en el flujo completo.

### Fase 7 — Migración

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T7.1 | Inventario y extracción | T0.2 | Scripts y datos extraídos de WordPress y del sistema PQR | Pendiente | Pendiente | Pendiente |
| T7.2 | Importación de contenido | T7.1 y T2.2 | Importador, mapeo de secciones y metadatos | Pendiente | Pendiente | Pendiente |
| T7.3 | Remediación documental | T7.2 | OCR, PDF etiquetado, alternativas HTML y checklist de accesibilidad | Pendiente | Pendiente | Pendiente |
| T7.4 | Redirecciones y validación | T7.2 y T4.9 | Mapa 301, validación de enlaces, fechas y duplicados | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** contenido legacy migrado, documentos prioritarios accesibles y sin enlaces públicos rotos.

### Fase 8 — QA y cumplimiento

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T8.1 | Accesibilidad | Fases 4, 5 y 6 | Auditoría axe, pruebas manuales, correcciones e informe WCAG 2.1 AA | Pendiente | Pendiente | Pendiente |
| T8.2 | Seguridad | Fases 2, 5 y 6 | SAST, DAST, cabeceras, dependencias e informe de hallazgos | Pendiente | Pendiente | Pendiente |
| T8.3 | Rendimiento y SEO | Fase 4 | Lighthouse, Core Web Vitals, sitemap y metadatos | Pendiente | Pendiente | Pendiente |
| T8.4 | Checklist de la Resolución 1519 | Fases 4, 5 y 6 | Checklist completo, evidencias y firmas | Pendiente | Pendiente | Pendiente |
| T8.5 | E2E y regresión | Fases 4, 5 y 6 | Suite Playwright y pruebas de humo de flujos críticos | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** sin hallazgos críticos de accesibilidad o seguridad y checklist normativo firmado.

### Fase 9 — Entrega

| ID | Tarea | Depende de | Entregable | Spec | Plan | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T9.1 | Dockerfiles y Compose de referencia | Fases 2 y 3 | `apps/web/Dockerfile`, `apps/api/Dockerfile` y `apps/api/docker-compose.yml` | Pendiente | Pendiente | Pendiente |
| T9.2 | Variables, healthchecks y migraciones | T9.1 | `.env.example`, healthchecks y comando de migración documentado | Pendiente | Pendiente | Pendiente |
| T9.3 | README y runbook | T9.1 | Documentación de build, arranque, migraciones y entrega | Pendiente | Pendiente | Pendiente |
| T9.4 | Smoke tests y capacitación | T9.2 y T9.3 | Pruebas de humo local y sesión de transferencia al equipo | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** artefactos de entrega listos para que la entidad despliegue sin cambios de código.

## 6. Secuencia recomendada

1. Fase 0.
2. Fase 1.
3. Fase 2 y Fase 3.
4. Fase 4 y Fase 5.
5. Fase 6.
6. Fase 7 en paralelo desde la Fase 4.
7. Fase 8.
8. Fase 9.

## 7. Reglas de actualización

- Al iniciar una tarea, cambiar su estado a `En curso`.
- Al crear su spec, reemplazar `Pendiente` por el enlace a la spec.
- Al crear su plan, reemplazar `Pendiente` por el enlace al plan.
- Al terminar, cambiar el estado a `Hecha`.
- Si una tarea se bloquea, indicar la causa en una línea debajo de la tabla de la fase.
- No crear specs ni planes sin orden explícita del usuario.
