# Dependencias del stack

Documento de referencia del catálogo de dependencias del monorepo. Complementa la constitución técnica y la spec T1.6.

## 1. Propósito

Todas las dependencias del stack se fijan en el catálogo de pnpm con una versión exacta. Cada workspace declara directamente lo que consume; no se acepta el acceso a dependencias transitivas. T1.6 instala y verifica el stack, pero no cablea sus paquetes en código de negocio.

## 2. Catálogo de T1.6

| Paquete                | Versión | Workspace                                    | Propósito                              | Tarea consumidora |
| :--------------------- | :------ | :------------------------------------------- | :------------------------------------- | :---------------- |
| `pg-boss`              | 12.38.2 | `apps/api`                                   | Colas y jobs persistentes              | T3.9              |
| `multer`               | 2.5.0   | `apps/api`                                   | Carga de archivos multipart            | T3.3              |
| `helmet`               | 8.3.0   | `apps/api`                                   | Cabeceras de seguridad                 | T3.12             |
| `express-rate-limit`   | 8.7.5   | `apps/api`                                   | Límites de solicitudes                 | T3.12             |
| `sanitize-html`        | 2.18.2  | `apps/api`                                   | Sanitización de HTML enriquecido       | T3.12             |
| `resend`               | 6.39.0  | `apps/api`                                   | Correo transaccional                   | T3.9              |
| `sharp`                | 0.35.5  | `apps/api`                                   | Procesamiento y miniaturas de imágenes | T3.3              |
| `file-type`            | 22.3.0  | `apps/api`                                   | Detección de firma binaria             | T3.3              |
| `cookie-parser`        | 1.4.7   | `apps/api`                                   | Lectura de cookies                     | T3.12             |
| `@types/multer`        | 2.3.0   | `apps/api`                                   | Tipos de Multer                        | T3.3              |
| `@types/cookie-parser` | 1.4.10  | `apps/api`                                   | Tipos de Cookie Parser                 | T3.12             |
| `@types/sanitize-html` | 2.16.2  | `apps/api`                                   | Tipos de Sanitize HTML                 | T3.12             |
| `zustand`              | 5.1.0   | `apps/web`                                   | Estado de interfaz en cliente          | T4 y T5           |
| `zod`                  | 4.6.7   | `apps/web`, `apps/api`, `packages/contracts` | Validación y contratos compartidos     | Transversal       |
| `zod-openapi`          | 6.0.2   | `apps/api`                                   | Generación de OpenAPI desde Zod        | T3.13             |
| `redoc`                | 3.2.0   | `apps/api`                                   | Documentación visual del contrato      | T3.13             |

No se agregan `@types/sharp`, `@types/file-type` ni `@types/resend`: Sharp y File-Type publican stubs obsoletos, y Resend incluye sus propios tipos.

Resend reemplazó a Nodemailer en T3.9 para el correo transaccional; no se usa SMTP.

Redoc 3.2.0 se usa únicamente por su bundle estático `redoc.standalone.js`; la API no importa el componente React. pnpm resuelve automáticamente sus peers, que no se declaran como dependencias directas de `apps/api`.

## 3. Reglas

- El catálogo de pnpm es la fuente única de versiones; no se usan rangos en los manifiestos.
- Cada workspace declara sus dependencias de ejecución y de desarrollo de forma directa.
- Si un paquete incluye tipos, no se agrega un paquete `@types` externo.
- No se incorporan paquetes de tipos marcados como obsoletos.
- Las dependencias deben ser compatibles con Node.js 24 LTS y pnpm 12.
- No se cablean dependencias en código de negocio sin una tarea que lo justifique.
- No se agregan secretos, credenciales ni variables de entorno en este catálogo.
- Sileo está excluido del stack. El toast propio accesible de T1.3 se mantiene como solución vigente.

## 4. Cómo agregar una dependencia

1. Agregar la versión exacta al catálogo de `pnpm-workspace.yaml`.
2. Declararla en el bloque de ejecución o desarrollo del workspace que la consume.
3. Verificar que el paquete sea compatible con Node.js 24 y pnpm 12.
4. Agregar o actualizar su smoke test de resolución en el workspace.
5. Actualizar este documento con propósito y tarea consumidora.
6. Ejecutar `pnpm install`, `pnpm install --frozen-lockfile`, `pnpm build` y `pnpm validate`.

## 5. Verificación

| Comando                          | Uso                                                   |
| :------------------------------- | :---------------------------------------------------- |
| `pnpm install`                   | Resuelve el catálogo y actualiza el lockfile.         |
| `pnpm install --frozen-lockfile` | Comprueba reproducibilidad sin modificar el lockfile. |
| `pnpm build`                     | Compila todas las aplicaciones y paquetes.            |
| `pnpm validate`                  | Ejecuta tokens, lint, tipos, cobertura, build y E2E.  |

Los smoke tests viven en `apps/api/src/dependencies.test.ts` y `apps/web/src/dependencies.test.ts`. Verifican que cada dependencia nueva se resuelve y expone al menos un export principal.

## 6. Notas de instalación

- Pg-boss resuelve `@opentelemetry/api` como peer del workspace; no se declara directamente en T1.6.
- Sharp usa binarios precompilados por plataforma y no requiere un script de build adicional.
- File-Type 22 es ESM y requiere Node.js 22 o superior; la API usa ESM y TypeScript `NodeNext`.
- Nodemailer 10.6.1 quedó registrado en `minimumReleaseAgeExclude` por la política de antigüedad de pnpm.
