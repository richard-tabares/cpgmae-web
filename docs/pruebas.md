# Estrategia de pruebas y calidad

Documento de referencia para las pruebas del portal CPGMAE. Aplica a todo el monorepo y complementa la constitución técnica y la spec T1.5.

## 1. Propósito

Toda tarea debe poder verificarse con los mismos tipos de prueba, los mismos comandos y los mismos umbrales. Una tarea no se considera terminada si no pasa la validación local y la verificación de accesibilidad.

## 2. Taxonomía

| Tipo                          | Alcance                                     | Ubicación                               | Herramienta                        |
| :---------------------------- | :------------------------------------------ | :-------------------------------------- | :--------------------------------- |
| Unitaria                      | Funciones, esquemas, utilidades y servicios | Junto al código, `src/**/*.test.ts`     | Vitest                             |
| Resolución de dependencias    | Catálogo y exports principales              | `src/**/dependencies.test.ts`           | Vitest                             |
| Componente                    | Componentes React y estados de interfaz     | Junto al código, `src/**/*.test.tsx`    | Vitest, Testing Library y jest-dom |
| Accesibilidad de componente   | Componentes interactivos renderizados       | `src/**/*.a11y.test.tsx`                | Vitest y vitest-axe                |
| Contrato                      | Contratos compartidos y cliente API         | `packages/**/src/**/*.test.ts`          | Vitest                             |
| Integración HTTP              | API Express con Supertest, sin PostgreSQL   | `apps/api/src/**/*.test.ts`             | Vitest y Supertest                 |
| Integración con base de datos | API con PostgreSQL de prueba                | `apps/api/src/**/*.integration.test.ts` | Vitest y PostgreSQL                |
| Extremo a extremo             | Rutas y flujos reales                       | `e2e/**/*.spec.ts`                      | Playwright                         |
| Accesibilidad de página       | Portada y catálogo                          | `e2e/a11y.spec.ts` con `@a11y`          | Playwright y axe                   |

## 3. Nombres y etiquetas

- Usar nombres descriptivos en español y orientados al comportamiento observable.
- Las pruebas unitarias y de componentes usan `*.test.ts` o `*.test.tsx`.
- Las pruebas de resolución de dependencias usan `dependencies.test.ts` y viven junto al código del workspace.
- Las pruebas de accesibilidad de componentes usan `*.a11y.test.tsx`.
- Las pruebas E2E usan `*.spec.ts` y viven en `e2e/`.
- Las pruebas E2E de accesibilidad incluyen la etiqueta `@a11y` en el título.
- No se permiten `.only`, `.skip` ni `.fixme`. ESLint los rechaza y los runners también fallan con pruebas enfocadas.

## 4. Datos de prueba

- Usar datos sintéticos y fábricas o fixtures por dominio.
- No incluir datos personales reales, credenciales ni secretos.
- Las pruebas unitarias y de componentes no usan red, servicios externos ni estado compartido.
- Las pruebas de integración HTTP de T1.7 usan Supertest y no requieren PostgreSQL.
- Las pruebas de integración con base de datos usan `cpgmae_test`, separada de `cpgmae_dev`.
- Cada prueba de integración con base de datos se ejecuta dentro de una transacción que se revierte al terminar.
- La suite de integración requiere `pnpm db:up` y un `TEST_DATABASE_URL` válido.

## 5. Integración y contratos pendientes

- T1.7 implementa Supertest para healthcheck, request ID, errores, límites de cuerpo y configuración.
- T2.1 implementa migraciones, seed, triggers y pruebas de integración sobre `cpgmae_test`.
- T2.2 a T2.6 implementan el modelo de contenido, misional, PQRSD, búsqueda, integridad y catálogos, con pruebas de integración sobre `cpgmae_test`.
- T3.1 implementa pruebas de autenticación, sesión, RBAC, MFA y auditoría con Better Auth sobre `cpgmae_test`.
- Las pruebas de autenticación cubren sign-in, `/api/v1/auth/me`, sesión vencida, bootstrap del administrador, MFA y auditoría.
- T3.9 implementa pruebas de plantillas, cola de correo, revalidación, vencimiento PQRSD y limpiezas programadas; ver evidencia en [T3.9-validacion](../.specs/fase-3/T3.9-validacion.md).
- T3.2 implementa pruebas de usuarios, roles, permisos, protecciones y auditoría; ver evidencia en [T3.2-validacion](../.specs/fase-3/T3.2-validacion.md).
- T3.3 implementa pruebas de archivos, medios, miniaturas, documentos, versiones y descargas; ver evidencia en [T3.3-validacion](../.specs/fase-3/T3.3-validacion.md).
- T3.4 implementa pruebas de páginas, noticias, categorías, etiquetas, programación, redirecciones, RSS y búsqueda; ver evidencia en [T3.4-validacion](../.specs/fase-3/T3.4-validacion.md).
- T3.5 implementa pruebas de menús, configuración, redirecciones, eventos, FAQ y galerías; ver evidencia en [T3.5-validacion](../.specs/fase-3/T3.5-validacion.md).
- T3.6 implementa pruebas de Transparencia, normas, comentarios moderados, contratos y documentos contractuales; ver evidencia en [T3.6-validacion](../.specs/fase-3/T3.6-validacion.md).
- T3.7 implementa pruebas de planes, presupuestos y rubros, informes, proyectos, datasets y recursos; ver evidencia en [T3.7-validacion](../.specs/fase-3/T3.7-validacion.md).
- T3.8 implementa pruebas de contratos, relevancia, filtros, facetas, exclusiones, resaltado y rate limit de búsqueda; ver evidencia en [T3.8-validacion](../.specs/fase-3/T3.8-validacion.md).
- T3.10 implementa pruebas de radicación, anonimato, plazos, secuencia, consulta, adjuntos, respuesta pública y rate limit; ver evidencia en [T3.10-validacion](../.specs/fase-3/T3.10-validacion.md).
- T3.11 implementa pruebas de bandeja, asignación, respuesta, notas internas, cierre, prórroga, reportes, snapshot, CSV y permisos administrativos; ver evidencia en [T3.11-validacion](../.specs/fase-3/T3.11-validacion.md).
- T3.12 implementa pruebas de cabeceras, origen, CSRF, rate limiting, bloqueo de login por intentos, IP confiable y sanitización XSS; ver evidencia en [T3.12-validacion](../.specs/fase-3/T3.12-validacion.md).
- T3.13 implementa pruebas de esquema, publicación de `/api/openapi.json`, cobertura de rutas, errores uniformes, ausencia de secretos, snapshot y detección de campos faltantes; ver evidencia en [T3.13-validacion](../.specs/fase-3/T3.13-validacion.md).
- T3.13-UI implementa pruebas de `/api/docs`, tema oscuro, CSP específica, assets locales, ausencia de CDN, descarga y estados de carga, vacío y error; ver evidencia en [T3.13-validacion](../.specs/fase-3/T3.13-validacion.md).
- La Fase 3 cuenta con [spec](../.specs/fase-3/fase-3-api-backend.spec.md) y [plan](../.specs/fase-3/fase-3-api-backend.plan.md) maestros para T3.2 a T3.13; las pruebas de contrato e integración se incorporan con cada tarea y se consolidan en T3.13.
- Los contratos compartidos de `@cpgmae/contracts` son la fuente única de tipos y validaciones.

## 6. Comandos

| Comando                  | Uso                                                                 |
| :----------------------- | :------------------------------------------------------------------ |
| `pnpm test`              | Pruebas unitarias y de componentes por paquete.                     |
| `pnpm test:coverage`     | Pruebas de todos los proyectos y cobertura global.                  |
| `pnpm test:a11y`         | Accesibilidad de componentes y de páginas.                          |
| `pnpm test:e2e`          | Humo E2E en escritorio y móvil; excluye `@a11y`.                    |
| `pnpm test:integration`  | Integración con PostgreSQL de prueba; requiere `pnpm db:up`.        |
| `pnpm lint`              | ESLint en paquetes y en `e2e/`; rechaza marcas prohibidas.          |
| `pnpm typecheck`         | TypeScript estricto en paquetes.                                    |
| `pnpm validate`          | Tokens, lint, typecheck, cobertura, build y E2E.                    |
| `pnpm validate:affected` | Validación de paquetes afectados; no exige cobertura global ni axe. |

`pnpm validate` no ejecuta `pnpm test:a11y`. La accesibilidad es un gate separado y obligatorio antes de cerrar una tarea.

## 7. Cobertura

- Umbral global agregado: 80 % en líneas, funciones, ramas y sentencias.
- El comando falla si cualquier métrica global queda por debajo del umbral.
- El reporte genera `coverage/`, que no se versiona.
- `scripts/coverage-by-package.mjs` imprime el resumen por paquete después de la cobertura.

Exclusiones registradas:

| Ruta                                                                 | Motivo                                                                        |
| :------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| `apps/web/src/app/**`                                                | Puntos de entrada de Next.js y catálogo interno; se verifican con E2E y axe.  |
| `apps/api/src/server.ts`                                             | Punto de entrada del proceso; su arranque se verifica al ejecutar la API.     |
| `apps/api/src/worker.ts`                                             | Punto de entrada del worker; su arranque se verifica con smoke del proceso.   |
| `apps/api/src/jobs/boss.ts`                                          | Configuración de pg-boss; se verifica con el arranque del worker.             |
| `apps/api/src/jobs/queue.ts`                                         | Adaptador de encolado; se verifica con el worker y la integración.            |
| `apps/api/src/jobs/worker.ts`                                        | Registro de handlers; se verifica con el arranque del worker.                 |
| `apps/api/src/jobs/handlers/cleanup.ts`                              | Limpiezas con base de datos; se verifican con la suite de integración.        |
| `apps/api/src/jobs/handlers/pqrsd-due-check.ts`                      | Vencimiento PQRSD; se verifica con la suite de integración.                   |
| `apps/api/src/core/email/email-service.ts`                           | Adaptador de persistencia y proveedor; se verifica con integración.           |
| `apps/api/src/modules/users/users.repository.ts`                     | Acceso a datos; se verifica con la suite de integración.                      |
| `apps/api/src/modules/users/users.controller.ts`                     | Adaptador HTTP; se verifica con la suite de integración y las guardas.        |
| `apps/api/src/modules/users/users.routes.ts`                         | Montaje HTTP; se verifica con la suite de integración.                        |
| `apps/api/src/modules/roles/rbac.repository.ts`                      | Acceso a datos; se verifica con la suite de integración.                      |
| `apps/api/src/modules/roles/roles.controller.ts`                     | Adaptador HTTP; se verifica con la suite de integración.                      |
| `apps/api/src/modules/roles/permissions.controller.ts`               | Adaptador HTTP; se verifica con la suite de integración.                      |
| `apps/api/src/modules/roles/roles.routes.ts`                         | Montaje HTTP; se verifica con la suite de integración.                        |
| `apps/api/src/modules/roles/permissions.routes.ts`                   | Montaje HTTP; se verifica con la suite de integración.                        |
| `apps/api/src/modules/audit/audit.repository.ts`                     | Acceso a datos; se verifica con la suite de integración.                      |
| `apps/api/src/modules/audit/audit.controller.ts`                     | Adaptador HTTP; se verifica con la suite de integración.                      |
| `apps/api/src/modules/audit/audit.routes.ts`                         | Montaje HTTP; se verifica con la suite de integración.                        |
| `apps/api/src/http/validation.ts`                                    | Adaptador de validación HTTP; se verifica con la suite de integración.        |
| `apps/api/src/modules/openapi/registry.ts`                           | Registro declarativo de rutas y esquemas; se verifica con OpenAPI y snapshot. |
| `apps/api/src/http/request-actor.ts`                                 | Adaptador de contexto HTTP; se verifica con la suite de integración.          |
| `apps/api/src/db/schema/**`                                          | Definiciones declarativas de tablas; se verifican con integración.            |
| `apps/api/src/db/migrations/**`                                      | SQL versionado; no es código TypeScript ejecutable.                           |
| `apps/api/src/db/seed/drizzle-rbac-store.ts`                         | Adaptador de persistencia; se verifica con la suite de integración.           |
| `apps/api/src/db/seed/fixtures/**`                                   | Datos de desarrollo; se verifican con la suite de integración y el seed.      |
| `apps/api/src/db/seed/seed-catalogs.ts`                              | Adaptador de catálogos; se verifica con la suite de integración.              |
| `apps/api/src/db/seed/seed-fixtures.ts`                              | Adaptador de fixtures; se verifica con la suite de integración.               |
| `apps/api/src/db/test/**`                                            | Helpers exclusivos de pruebas de integración.                                 |
| `apps/web/src/lib/design-tokens/tokens.generated.ts`                 | Generado desde `tokens.json`.                                                 |
| `apps/web/src/lib/design-tokens/types.ts`                            | Solo tipos.                                                                   |
| `**/*.d.ts`, `**/*.test.*`, `**/*.a11y.test.*`, `**/vitest.setup.ts` | Tipos y pruebas.                                                              |

Cualquier exclusión nueva debe registrarse aquí con su motivo y alcance.

## 8. Accesibilidad

- axe se ejecuta sobre WCAG 2.1 A y AA.
- En componentes se analiza el DOM renderizado y se desactiva `color-contrast` porque jsdom no calcula estilos reales; el contraste se verifica en E2E.
- En páginas se analizan la portada y el catálogo en escritorio y en viewport móvil de 360 × 800.
- Cualquier violación hace fallar `pnpm test:a11y`.
- No se deshabilita una regla sin justificación registrada y revisión al cierre de fase.
- La prueba manual con teclado y lector de pantalla se completa en T7.1.

## 9. Marcas prohibidas

- `.only` y `.skip` se rechazan con `@vitest/eslint-plugin` y con `allowOnly: false`.
- `.only`, `.skip` y `.fixme` se rechazan con `eslint-plugin-playwright` y `forbidOnly: true`.
- Una prueba temporal debe eliminarse antes de cerrar la tarea, no quedarse deshabilitada.

## 10. Integración continua y definición de terminado

- El CI lo administra el usuario; el repositorio no incluye workflows.
- El pipeline debe ejecutar `pnpm validate` y `pnpm test:a11y` como gates separados.
- Antes de cerrar una tarea: `pnpm validate`, `pnpm test:a11y`, `pnpm format:check` y revisión de la evidencia.
- No se crea commit ni push sin autorización explícita.

## 11. Solución de problemas

- Instalar el navegador una vez con `pnpm exec playwright install chromium`.
- Detener un servidor de producción en el puerto 3000 antes de E2E; el catálogo solo existe en desarrollo.
- Si el reporte por paquete no aparece, verificar que `coverage/coverage-summary.json` exista.
- Si una prueba de accesibilidad falla, revisar regla, impacto y selector en la salida antes de deshabilitar nada.
- Si axe de componentes emite avisos de canvas, confirmar que `color-contrast` sigue desactivado solo en jsdom.
- Si `test:integration` falla por conexión, verificar `pnpm db:status`, `TEST_DATABASE_URL` y que PostgreSQL sea 18 o superior.
- Si una prueba de Better Auth falla por sesión, revisar `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` y los orígenes confiables.
