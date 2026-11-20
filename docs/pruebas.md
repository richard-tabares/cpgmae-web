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
- Las pruebas de contrato de endpoints de negocio se implementarán cuando existan endpoints reales.
- Los contratos compartidos de `@cpgmae/contracts` son la fuente única de tipos y validaciones.
- Mientras no existan endpoints de negocio, esas suites permanecen documentadas como pendientes y no se declaran aprobadas.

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

| Ruta                                                                 | Motivo                                                                       |
| :------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| `apps/web/src/app/**`                                                | Puntos de entrada de Next.js y catálogo interno; se verifican con E2E y axe. |
| `apps/api/src/server.ts`                                             | Punto de entrada del proceso; su arranque se verifica al ejecutar la API.    |
| `apps/api/src/db/schema/**`                                          | Definiciones declarativas de tablas; se verifican con integración.           |
| `apps/api/src/db/migrations/**`                                      | SQL versionado; no es código TypeScript ejecutable.                          |
| `apps/api/src/db/seed/drizzle-rbac-store.ts`                         | Adaptador de persistencia; se verifica con la suite de integración.          |
| `apps/api/src/db/seed/fixtures/**`                                   | Datos de desarrollo; se verifican con la suite de integración y el seed.     |
| `apps/api/src/db/seed/seed-catalogs.ts`                              | Adaptador de catálogos; se verifica con la suite de integración.             |
| `apps/api/src/db/seed/seed-fixtures.ts`                              | Adaptador de fixtures; se verifica con la suite de integración.              |
| `apps/api/src/db/test/**`                                            | Helpers exclusivos de pruebas de integración.                                |
| `apps/web/src/lib/design-tokens/tokens.generated.ts`                 | Generado desde `tokens.json`.                                                |
| `apps/web/src/lib/design-tokens/types.ts`                            | Solo tipos.                                                                  |
| `**/*.d.ts`, `**/*.test.*`, `**/*.a11y.test.*`, `**/vitest.setup.ts` | Tipos y pruebas.                                                             |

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
