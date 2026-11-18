# CPGMAE — Portal institucional

Monorepo del portal público y del panel administrativo de la Corporación Centro Provincial de Gestión Minero Agroempresarial del Alto Nordeste Antioqueño.

## Requisitos

- Node.js 24 LTS.
- pnpm 12.
- Git.

## Instalación

```bash
corepack enable
pnpm install
```

No se requieren variables de entorno para el desarrollo de esta fase.

## Comandos

| Comando                  | Descripción                                                                         |
| :----------------------- | :---------------------------------------------------------------------------------- |
| `pnpm dev`               | Levanta el frontend en `http://localhost:3000` y la API en `http://localhost:3001`. |
| `pnpm lint`              | Ejecuta ESLint en todos los paquetes.                                               |
| `pnpm typecheck`         | Ejecuta TypeScript en modo estricto.                                                |
| `pnpm test`              | Ejecuta las pruebas unitarias con Vitest.                                           |
| `pnpm build`             | Compila las aplicaciones y paquetes.                                                |
| `pnpm test:e2e`          | Ejecuta la prueba E2E de humo con Playwright.                                       |
| `pnpm format`            | Formatea el código con Prettier.                                                    |
| `pnpm format:check`      | Verifica el formato sin modificar archivos.                                         |
| `pnpm validate`          | Ejecuta lint, typecheck, pruebas, build y E2E.                                      |
| `pnpm validate:affected` | Valida los paquetes afectados desde el último commit.                               |

### Playwright

La primera vez hay que instalar el navegador:

```bash
pnpm exec playwright install chromium
```

## Estructura

```text
apps/
  api/        API Express
  web/        Frontend Next.js
packages/
  config/     Configuraciones compartidas de TypeScript, ESLint y Prettier
e2e/          Pruebas E2E de Playwright
```

## Ramas

- `main` es la rama estable.
- `develop` es la rama de integración y se crea después del primer commit autorizado.
- Las ramas de funcionalidad son cortas y salen de `develop`.
- No se crea ningún commit ni se hace push sin autorización explícita.

## CI

El CI lo administra el usuario directamente. El repositorio no incluye workflows y entrega los scripts locales de lint, typecheck, pruebas y build para que el CI los invoque.

## Nota

`web-legacy/` es el sitio anterior y no forma parte del workspace ni del repositorio. Se conserva solo en local para la migración de la Fase 7.
