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
- Las fases se ejecutan en orden, de la 0 a la 8. No se inicia una fase hasta que la anterior esté cerrada, salvo dependencias explícitas.
- Las tareas de una fase pueden ejecutarse en paralelo si no comparten archivos y sus dependencias están resueltas.
- Un cambio de alcance se refleja primero en `Sitio Web.md` y luego en este backlog.
- Lo implementado se reubica en la fase correspondiente conservando su evidencia.
- La tabla de mapeo de IDs preserva la trazabilidad de la reorganización del 20/11/2026.
- La validación de archivos se realiza en la aplicación.
- El despliegue inicial se acompaña; la operación continua, backups, TLS, DNS y monitoreo de infraestructura los gestiona la entidad.

## 2. Estados

| Estado     | Significado                                      |
| :--------- | :----------------------------------------------- |
| `Pendiente` | No iniciada.                                     |
| `En curso`  | En desarrollo.                                   |
| `Bloqueada` | Espera una decisión, dependencia o contenido.    |
| `Hecha`     | Implementada y verificada.                       |

## 3. Specs y planes

- Spec: `pendiente de orden` hasta que el usuario la solicite.
- Plan: `pendiente de orden` hasta que el usuario lo solicite.
- Nomenclatura: `.specs/fase-N/TN.M-nombre.spec.md` y `.specs/fase-N/TN.M-nombre.plan.md`.
- Una tarea puede marcarse `No aplica` cuando sea puramente operativa o de discovery y no requiera spec/plan.
- No se crean specs ni planes nuevos sin orden explícita del usuario.

## 4. Resumen de fases

| Fase | Nombre                  | Objetivo                                                                       | Tareas |
| :--- | :---------------------- | :----------------------------------------------------------------------------- | :----- |
| 0    | Preparación             | Confirmar alcance, inventario e identidad visual.                              | 3      |
| 1    | Entorno y fundaciones   | Monorepo, contratos, diseño, PostgreSQL, pruebas, dependencias y bootstrap API. | 8      |
| 2    | Base de datos           | Esquema completo, migraciones, índices, catálogos y seeds.                     | 6      |
| 3    | API / Backend           | Endpoints de negocio, archivos, búsqueda, PQRSD, jobs, seguridad y OpenAPI.    | 13     |
| 4    | Portal público          | Layout, páginas públicas, Transparencia, búsqueda, noticias, PQRSD y SEO.      | 15     |
| 5    | Panel administrativo    | CMS, medios, módulos misionales, usuarios, PQRSD y reportes.                   | 10     |
| 6    | Migración               | Extracción, importación, remediación, redirecciones y corte.                   | 6      |
| 7    | QA y cumplimiento       | Accesibilidad, seguridad, rendimiento y Resolución 1519.                       | 5      |
| 8    | Despliegue y entrega    | Dockerfiles, variables, documentación, despliegue inicial y capacitación.      | 8      |

Total: 74 tareas.

## 5. Fases y tareas

### Fase 0 — Preparación

| ID   | Tarea                                                        | Depende de | Entregable                                                                                                                    | Spec                                                                                                 | Plan                                                                                                 | Estado |
| :--- | :----------------------------------------------------------- | :--------- | :---------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :----- |
| T0.1 | Confirmar alcance, actores y criterios de aceptación          | —          | `Sitio Web.md` validado con la entidad                                                                                         | [T0.1-confirmar-alcance](./.specs/fase-0/T0.1-confirmar-alcance.spec.md)                             | No aplica                                                                                            | Hecha  |
| T0.2 | Inventario del sitio legacy y fuentes de contenido            | —          | Inventario de URLs, páginas, noticias, medios, documentos, normatividad, convenios y galerías                                  | [T0.2-inventario-legacy](./.specs/fase-0/T0.2-inventario-legacy.spec.md)                             | [T0.2-inventario-legacy](./.specs/fase-0/T0.2-inventario-legacy.plan.md)                             | Hecha  |
| T0.3 | Identidad visual, tokens y convenciones de contenido          | T0.1       | Paleta, tipografía, espaciado y guía editorial inicial                                                                         | [T0.3-identidad-visual](./.specs/fase-0/T0.3-identidad-visual.spec.md)                               | [T0.3-identidad-visual](./.specs/fase-0/T0.3-identidad-visual.plan.md)                               | Hecha  |

> Nota: T0.1 se cerró como `Hecha` por decisión del usuario del 17/11/2026, sin acta ni validación de la entidad.
> Nota: T0.2 se cerró como `Hecha` por decisión del usuario del 17/11/2026; evidencia en `.specs/fase-0/T0.2-inventario/`. Quedan 41 originales faltantes y los metadatos de normas son inferidos porque `bd_cpgmae` no está disponible.
> Nota: T0.3 se cerró como `Hecha` por decisión del usuario del 17/11/2026; evidencia en `.specs/fase-0/T0.3-identidad/`. Identidad versión 1.0.0 sin aprobación formal; logo vectorial y manual de marca pendientes.
> Nota: T0.2 excluye el inventario PQRSD por decisión del 17/11/2026; el histórico se aborda en la Fase 6.

**Cierre de fase:** alcance aprobado, inventario disponible y lineamientos visuales definidos.

### Fase 1 — Entorno y fundaciones

| ID   | Tarea                                          | Depende de | Entregable                                                                                                                                                                                      | Spec                                                                                                 | Plan                                                                                                 | Estado    |
| :--- | :--------------------------------------------- | :--------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :-------- |
| T1.1 | Monorepo, tooling y CI                         | T0.3       | pnpm workspaces, Turborepo, TypeScript, ESLint, Prettier, Vitest, Playwright y validación local lista para CI                                                                                    | [T1.1-monorepo-tooling-ci](./.specs/fase-1/T1.1-monorepo-tooling-ci.spec.md)                         | [T1.1-monorepo-tooling-ci](./.specs/fase-1/T1.1-monorepo-tooling-ci.plan.md)                         | Hecha     |
| T1.2 | Contratos compartidos y cliente API            | T1.1       | `packages/contracts`, `packages/api-client`, esquemas comunes y errores tipados                                                                                                                 | [T1.2-contratos-cliente-api](./.specs/fase-1/T1.2-contratos-cliente-api.spec.md)                     | [T1.2-contratos-cliente-api](./.specs/fase-1/T1.2-contratos-cliente-api.plan.md)                     | Hecha     |
| T1.3 | Sistema de diseño accesible                    | T0.3, T1.1 | Tokens, componentes base y catálogo de estados accesibles                                                                                                                                       | [T1.3-sistema-diseno-accesible](./.specs/fase-1/T1.3-sistema-diseno-accesible.spec.md)               | [T1.3-sistema-diseno-accesible](./.specs/fase-1/T1.3-sistema-diseno-accesible.plan.md)               | Hecha     |
| T1.4 | Entorno local y PostgreSQL                     | T1.1       | Docker Compose de desarrollo, `.env.example` y scripts de arranque                                                                                                                              | [T1.4-entorno-local-postgresql](./.specs/fase-1/T1.4-entorno-local-postgresql.spec.md)               | [T1.4-entorno-local-postgresql](./.specs/fase-1/T1.4-entorno-local-postgresql.plan.md)               | Hecha     |
| T1.5 | Estrategia de pruebas y calidad                | T1.1       | Configuración de Vitest, Playwright, axe y convenciones de prueba                                                                                                                               | [T1.5-estrategia-pruebas-calidad](./.specs/fase-1/T1.5-estrategia-pruebas-calidad.spec.md)           | [T1.5-estrategia-pruebas-calidad](./.specs/fase-1/T1.5-estrategia-pruebas-calidad.plan.md)           | Hecha     |
| T1.6 | Dependencias del stack frontend y backend      | T1.1       | Catálogo y paquetes completos: pg-boss, multer, helmet, express-rate-limit, sanitize-html, nodemailer, sharp, file-type, cookie-parser, zustand, zod en web y tipos; toast propio; build verificado | [T1.6-dependencias-stack-frontend-backend](./.specs/fase-1/T1.6-dependencias-stack-frontend-backend.spec.md) | [T1.6-dependencias-stack-frontend-backend](./.specs/fase-1/T1.6-dependencias-stack-frontend-backend.plan.md) | Hecha     |
| T1.7 | Bootstrap técnico de la API                    | T1.1, T1.2 | App Express, validación de entorno, request ID, manejo de errores y `/api/health`                                                                                                               | [T1.7-bootstrap-express](./.specs/fase-1/T1.7-bootstrap-express.spec.md)                             | [T1.7-bootstrap-express](./.specs/fase-1/T1.7-bootstrap-express.plan.md)                             | Hecha     |
| T1.8 | Almacenamiento local de uploads                | T1.4, T1.6 | `UPLOAD_DIR`, volumen de desarrollo, permisos y `.gitignore` para archivos de desarrollo                                                                                                        | [T1.8-almacenamiento-local-uploads](./.specs/fase-1/T1.8-almacenamiento-local-uploads.spec.md)       | [T1.8-almacenamiento-local-uploads](./.specs/fase-1/T1.8-almacenamiento-local-uploads.plan.md)       | Hecha     |

> Nota: T1.1 se cerró como `Hecha` el 18/11/2026 con validación local completa (lint, typecheck, test, build y E2E), sin workflows de CI y sin commit. Evidencia: [T1.1-validacion](./.specs/fase-1/T1.1-validacion.md).
> Nota: T1.2 se cerró como `Hecha` el 19/11/2026 con validación local completa (lint, typecheck, test, build y E2E), 46 pruebas de contratos y 41 del cliente, sin commit. Evidencia: [T1.2-validacion](./.specs/fase-1/T1.2-validacion.md).
> Nota: T1.3 se cerró como `Hecha` el 19/11/2026 con validación local completa (tokens:check, format, lint, typecheck, test, build y E2E), 93 pruebas web y verificación del catálogo en producción, sin commit. Evidencia: [T1.3-validacion](./.specs/fase-1/T1.3-validacion.md).
> Nota: T1.4 se cerró como `Hecha` el 19/11/2026 con PostgreSQL 18.7, arranque, salud, persistencia, reset y errores validados, sin commit. Evidencia: [T1.4-validacion](./.specs/fase-1/T1.4-validacion.md).
> Nota: T1.5 se cerró como `Hecha` el 19/11/2026 con cobertura global de 93.52 %, 187 pruebas, 17 pruebas axe de componentes y 4 E2E de accesibilidad, sin commit. Evidencia: [T1.5-validacion](./.specs/fase-1/T1.5-validacion.md).
> Nota: T1.7 se reubicó desde T2.1 (estructura anterior) el 20/11/2026; su evidencia se conserva en [T1.7-validacion](./.specs/fase-1/T1.7-validacion.md).
> Nota: T1.6 se cerró como `Hecha` el 20/11/2026 con catálogo exacto, smoke tests de resolución, 301 pruebas, cobertura global de 94.38 %, build, E2E y accesibilidad en verde, sin commit. Se excluye Sileo y se mantiene el toast propio. Evidencia: [T1.6-validacion](./.specs/fase-1/T1.6-validacion.md).
> Nota: T1.8 se cerró como `Hecha` el 20/11/2026 con `UPLOAD_DIR` validado, carpeta local con permisos `0750`, `storage:init` idempotente, 322 pruebas, cobertura global de 94.28 % y validación completa en verde, sin commit. Evidencia: [T1.8-validacion](./.specs/fase-1/T1.8-validacion.md).
> Nota: La Fase 1 queda cerrada con T1.1 a T1.8 completadas.

**Cierre de fase:** pipeline verde, entorno local reproducible, contratos base disponibles, dependencias instaladas y bootstrap de la API operativo.

### Fase 2 — Base de datos

| ID   | Tarea                                                          | Depende de          | Entregable                                                                                                                                                                  | Spec                                                                                                             | Plan                                                                                                             | Estado    |
| :--- | :------------------------------------------------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :-------- |
| T2.1 | Drizzle, esquema de autenticación y seguridad, migraciones y seed | T1.4, T1.7          | Conexión PostgreSQL, esquema de autenticación y seguridad, migración inicial, seed RBAC, triggers y readiness real                                                          | [T2.1-drizzle-esquema-migraciones-seed](./.specs/fase-2/T2.1-drizzle-esquema-migraciones-seed.spec.md)           | [T2.1-drizzle-esquema-migraciones-seed](./.specs/fase-2/T2.1-drizzle-esquema-migraciones-seed.plan.md)           | Hecha     |
| T2.2 | Esquema de contenido                                           | T2.1                | Páginas, noticias, categorías, etiquetas, medios, documentos, versiones, galerías, menús, redirecciones, configuración, eventos y FAQ; sin revisiones ni flujo editorial     | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.spec.md#t22)                                           | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.plan.md#t22)                                           | Hecha |
| T2.3 | Esquema misional                                               | T2.1                | Normatividad, comentarios normativos, contratos, documentos contractuales, proyectos, planes, informes, presupuestos, secciones e ítems de transparencia, datasets y recursos | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.spec.md#t23)                                           | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.plan.md#t23)                                           | Hecha |
| T2.4 | Esquema PQRSD                                                  | T2.1                | Solicitudes, mensajes, adjuntos, historial de estados, asignaciones y reportes PQRSD                                                                                        | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.spec.md#t24)                                           | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.plan.md#t24)                                           | Hecha |
| T2.5 | Búsqueda, índices e integridad                                 | T2.2, T2.3, T2.4    | `tsvector`, `pg_trgm`, `unaccent`, índices por tipo, sección, fecha y categoría; URLs canónicas únicas, checksums, claves foráneas y triggers                              | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.spec.md#t25)                                           | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.plan.md#t25)                                           | Hecha |
| T2.6 | Catálogos y seeds                                              | T2.2, T2.3, T2.4    | Rol `admin`, permiso `system:all`, 10 secciones de Transparencia, configuración inicial y fixtures de desarrollo; idempotentes                                               | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.spec.md#t26)                                           | [fase-2-modelo-datos](./.specs/fase-2/fase-2-modelo-datos.plan.md#t26)                                           | Hecha |

> Nota: T2.1 se reubicó desde T2.2 (estructura anterior) el 20/11/2026; su evidencia se conserva en [T2.1-validacion](./.specs/fase-2/T2.1-validacion.md).
> Nota: la Fase 2 cuenta con el documento maestro [Spec](./.specs/fase-2/fase-2-modelo-datos.spec.md) y [Plan](./.specs/fase-2/fase-2-modelo-datos.plan.md), que cubren la revisión de T2.1 y la ejecución de T2.2 a T2.6.
> Nota: se eliminan las revisiones de páginas y noticias y el flujo editorial; el administrador publica directamente y el contenido se conserva con borrado lógico.
> Nota: se mantiene un único rol `admin` con `system:all`; T2.6 no crea roles adicionales.
> Nota: la Fase 2 completa el modelo de la sección 13 de `Sitio Web.md` antes de construir los endpoints de negocio.
> Nota: T2.2 a T2.6 se implementaron y validaron el 20/11/2026; evidencia en [fase-2-modelo-datos-validacion](./.specs/fase-2/fase-2-modelo-datos-validacion.md).
> Nota: participación y agenda de citas no tienen tablas explícitas en la sección 13; se resolverán con páginas, documentos o tablas nuevas según la decisión funcional pendiente.

**Cierre de fase:** todas las tablas, índices y catálogos existen; migraciones reproducibles y seeds idempotentes.

### Fase 3 — API / Backend

| ID    | Tarea                                                       | Depende de              | Entregable                                                                                                                                                            | Spec                                                                                       | Plan                                                                                       | Estado    |
| :---- | :---------------------------------------------------------- | :---------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :-------- |
| T3.1  | Better Auth, RBAC y MFA                                     | T2.1                    | Autenticación, sesiones, roles, permisos, MFA y guardas                                                                                                                | [T3.1-better-auth-rbac-mfa](./.specs/fase-3/T3.1-better-auth-rbac-mfa.spec.md)             | [T3.1-better-auth-rbac-mfa](./.specs/fase-3/T3.1-better-auth-rbac-mfa.plan.md)             | Hecha     |
| T3.2  | Usuarios, roles, permisos y auditoría                       | T3.1, T3.9              | CRUD completo de usuarios, roles y permisos, asignación de roles, protecciones del sistema y visor de auditoría                                                          | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t32)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t32)                       | Hecha     |
| T3.3  | Archivos, medios y documentos                               | T1.8, T2.2, T3.1        | Carga con multer; validación de MIME, extensión, tamaño y firma binaria; `UPLOAD_DIR`; checksum; miniaturas 320/768/1280; versiones y descarga controlada             | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t33)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t33)                       | Hecha     |
| T3.4  | Páginas y noticias                                          | T2.2, T3.3, T3.9        | CRUD de páginas y noticias, publicación directa, categorías, etiquetas, programación, vista previa, borrado lógico, RSS y revalidación                                | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t34)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t34)                       | Hecha     |
| T3.5  | Menús, configuración, redirecciones, eventos, FAQ y galerías | T2.2, T3.3              | CRUD de menús, configuración, redirecciones, eventos, preguntas frecuentes, galerías y elementos                                                                        | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t35)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t35)                       | Hecha     |
| T3.6  | Transparencia, normatividad y contratación                  | T2.3, T3.3              | CRUD de secciones e ítems de transparencia, normas, comentarios normativos moderados, contratos y documentos contractuales                                             | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t36)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t36)                       | Hecha     |
| T3.7  | Planeación, presupuesto, informes, proyectos y datos abiertos | T2.3, T3.3              | CRUD de planes, presupuestos, informes, proyectos, datasets y recursos                                                                                                  | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t37)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t37)                       | Hecha     |
| T3.8  | Búsqueda                                                    | T2.5, T3.4 a T3.7       | Endpoint `/api/v1/search`, filtros, facetas, paginación y resultados agrupados                                                                                          | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t38)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t38)                       | Hecha     |
| T3.9  | Jobs, worker y correo                                       | T2.1, T3.1              | pg-boss, worker, Resend, plantillas, notificaciones, limpieza de sesiones e intentos y alertas por fallos                                                              | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t39)                       | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t39)                       | Hecha     |
| T3.10 | PQRSD público                                               | T2.4, T3.3, T3.9        | Contratos, radicación, radicado, estados y plazos, acuse, correo y consulta de estado                                                                                  | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t310)                      | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t310)                      | Hecha     |
| T3.11 | PQRSD administrativo                                        | T3.2, T3.10             | Bandeja, asignación, respuesta, historial, control de plazos, reportes y exportación CSV                                                                                | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t311)                      | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t311)                      | Hecha     |
| T3.12 | Seguridad de API y sanitización                             | T3.1 a T3.11            | helmet, rate limiting, CSRF, validación de origen, sanitización integrada en contenido y cabeceras de seguridad                                                         | [T3.12-seguridad-api](./.specs/fase-3/T3.12-seguridad-api.spec.md)                         | [T3.12-seguridad-api](./.specs/fase-3/T3.12-seguridad-api.plan.md)                         | Hecha     |
| T3.13 | OpenAPI, contratos y pruebas de integración                 | T3.1 a T3.12            | OpenAPI desde contratos, `/api/openapi.json`, pruebas de esquema, contrato e integración de toda la API                                                                 | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.spec.md#t313)                      | [fase-3-api-backend](./.specs/fase-3/fase-3-api-backend.plan.md#t313)                      | Hecha     |

> Nota: T3.1 se reubicó desde T2.3 (estructura anterior) el 20/11/2026; su evidencia se conserva en [T3.1-validacion](./.specs/fase-3/T3.1-validacion.md).
> Nota: la Fase 3 cuenta con los documentos maestros [Spec](./.specs/fase-3/fase-3-api-backend.spec.md) y [Plan](./.specs/fase-3/fase-3-api-backend.plan.md), que cubren T3.2 a T3.13; T3.1 y T3.12 conservan sus documentos y se referencian desde el maestro.
> Nota: el correo transaccional usa Resend; T3.9 retira SMTP y Nodemailer y se ejecuta antes de T3.2 para habilitar el restablecimiento de contraseña y la revalidación. Evidencia: [T3.9-validacion](./.specs/fase-3/T3.9-validacion.md).
> Nota: T3.2 se implementó y validó el 20/11/2026; evidencia en [T3.2-validacion](./.specs/fase-3/T3.2-validacion.md).
> Nota: T3.3 se implementó y validó el 20/11/2026; evidencia en [T3.3-validacion](./.specs/fase-3/T3.3-validacion.md).
> Nota: T3.4 se implementó y validó el 20/11/2026; evidencia en [T3.4-validacion](./.specs/fase-3/T3.4-validacion.md).
> Nota: T3.5 se implementó y validó el 20/11/2026; evidencia en [T3.5-validacion](./.specs/fase-3/T3.5-validacion.md).
> Nota: T3.6 se implementó y validó el 20/11/2026; evidencia en [T3.6-validacion](./.specs/fase-3/T3.6-validacion.md).
> Nota: T3.7 se implementó y validó el 20/11/2026; evidencia en [T3.7-validacion](./.specs/fase-3/T3.7-validacion.md).
> Nota: T3.8 se implementó y validó el 20/11/2026; evidencia en [T3.8-validacion](./.specs/fase-3/T3.8-validacion.md).
> Nota: T3.10 se implementó y validó el 20/11/2026; evidencia en [T3.10-validacion](./.specs/fase-3/T3.10-validacion.md).
> Nota: T3.11 se implementó y validó el 20/11/2026; evidencia en [T3.11-validacion](./.specs/fase-3/T3.11-validacion.md).
> Nota: T3.12 se implementó y validó el 20/11/2026; evidencia en [T3.12-validacion](./.specs/fase-3/T3.12-validacion.md). Reutiliza la spec y el plan de la antigua T2.4, con alcance ajustado a una API completa y sanitización integrada.
> Nota: T3.13 se implementó y validó el 20/11/2026; evidencia en [T3.13-validacion](./.specs/fase-3/T3.13-validacion.md).
> Nota: T3.13 incluye la UI de documentación Redoc en `/api/docs`; especificación y plan en [T3.13-ui-docs](./.specs/fase-3/T3.13-ui-docs.spec.md).
> Nota: La Fase 3 queda cerrada con T3.1 a T3.13 completadas.
> Nota: al cerrar la Fase 3 se revisa OpenAPI contra las páginas públicas y los módulos del panel antes de iniciar la Fase 4.

**Cierre de fase:** API completa, segura, documentada y con pruebas de contrato e integración.

### Fase 4 — Portal público

| ID    | Tarea                                               | Depende de                        | Entregable                                                                                   | Spec                                                                                                            | Plan                                                                                                            | Estado    |
| :---- | :-------------------------------------------------- | :-------------------------------- | :------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :-------- |
| T4.1  | Layout GOV.CO y navegación accesible                | T1.3                              | Top bar, header, footer, skip link, menú principal, menú móvil y breadcrumbs                 | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t41)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t41)                                       | Hecha     |
| T4.2  | Cliente API, sesión y guardas                       | T1.2, T3.1                        | Cliente tipado, helpers de sesión y protección de rutas administrativas                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t42)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t42)                                       | Hecha     |
| T4.3  | BFF de revalidación y manejo de errores             | T4.2                              | Revalidación, error boundaries, estados de carga y vacío                                     | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t43)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t43)                                       | Hecha     |
| T4.4  | Páginas base, políticas, mapa del sitio y errores   | T4.1, T4.3                        | 404, 500, términos, privacidad, derechos de autor, accesibilidad y mapa del sitio            | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t44)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t44)                                       | Hecha     |
| T4.5  | SEO, sitemap y JSON-LD                              | T4.1                              | Metadatos, `sitemap.xml`, `robots.txt` y datos estructurados base                            | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t45)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t45)                                       | Hecha     |
| T4.6  | Home                                                | T3.4, T3.6, T3.7, T4.1, T4.2, T4.3 | Hero, accesos rápidos, noticias, proyectos, datos abiertos y calendario                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t46)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t46)                                       | Hecha     |
| T4.7  | Institucional y galería                             | T3.5, T4.6                        | Quiénes somos, misión, visión, objetivos, MIPG y galería                                     | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t47)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t47)                                       | Hecha     |
| T4.8  | Transparencia y sus 10 secciones                    | T3.6, T4.6                        | Landing, 10 secciones, listados cronológicos, fechas y fuente única                          | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t48)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t48)                                       | Hecha     |
| T4.9  | Normatividad y contratación                         | T3.6, T4.8                        | Normas, proyectos normativos, SECOP, convenios, manuales y cuantías                          | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t49)                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t49)                                       | Hecha     |
| T4.10 | Planeación, presupuesto, informes y datos abiertos  | T3.7, T4.8                        | Planes, presupuesto, informes, proyectos, datasets y enlace a datos.gov.co                   | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t410)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t410)                                      | Hecha     |
| T4.11 | Documentos y buscador                               | T3.3, T3.8, T4.8                  | Descarga, detalle de documento, búsqueda full-text y filtros                                 | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t411)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t411)                                      | Hecha     |
| T4.12 | Noticias                                            | T3.4, T4.1                        | Listado, detalle, categorías, etiquetas, RSS y JSON-LD                                       | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t412)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t412)                                      | Hecha     |
| T4.13 | Atención y Servicios + Participa                    | T3.5, T4.1                        | Canales, PQRSD, citas, preguntas frecuentes, portafolio, trámites y participación            | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t413)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t413)                                      | Hecha     |
| T4.14 | PQRSD formulario y seguimiento                      | T3.10, T4.1                       | Formulario accesible, adjuntos, estados y línea de tiempo                                    | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t414)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t414)                                      | Hecha     |
| T4.15 | Redirecciones 301 y validación de enlaces           | T3.5, T4.4                        | Consumo de redirecciones, verificador de enlaces y sincronización con sitemap                | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.spec.md#t415)                                      | [fase-4-portal-publico](./.specs/fase-4/fase-4-portal-publico.plan.md#t415)                                      | Hecha     |

> Nota: la Fase 4 cuenta con los documentos maestros [Spec](./.specs/fase-4/fase-4-portal-publico.spec.md) y [Plan](./.specs/fase-4/fase-4-portal-publico.plan.md), que cubren T4.1 a T4.15; T4.1 a T4.3 se implementan primero como base compartida.
> Nota: participación, agenda de citas, trámites y portafolio se resuelven con páginas, FAQ, eventos, documentos y enlaces externos; no se crean tablas nuevas.
> Nota: el plan identifica ajustes mínimos de API sin migraciones: settings de contacto, resolución pública de redirecciones, proyectos normativos, sitemap, metadatos de media y versiones públicas de documentos.
> Nota: T4.1 a T4.15 se implementaron y validaron el 20/11/2026; evidencia en [fase-4-validacion](./.specs/fase-4/fase-4-validacion.md).

**Cierre de fase:** todas las rutas públicas navegables, las 10 secciones de Transparencia, búsqueda, noticias y PQRSD público funcionando contra la API completa.

### Fase 5 — Panel administrativo

| ID    | Tarea                                                          | Depende de           | Entregable                                                                                   | Spec      | Plan      | Estado    |
| :---- | :------------------------------------------------------------- | :------------------- | :------------------------------------------------------------------------------------------- | :-------- | :-------- | :-------- |
| T5.1  | Shell y dashboard                                              | T3.1, T4.1           | Layout administrativo, navegación y dashboard inicial                                        | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#52-t51--autenticación-shell-y-dashboard) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#41-t51--autenticación-shell-y-dashboard) | Hecha     |
| T5.2  | Páginas y noticias                                             | T3.4, T5.1           | CRUD, publicación directa, borrado lógico y vista previa                                     | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#53-t52--páginas-y-noticias) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#42-t52--páginas-y-noticias) | Hecha     |
| T5.3  | Documentos y medios                                            | T3.3, T5.1           | CRUD de documentos, versiones, biblioteca de medios y alt obligatorio                        | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#54-t53--documentos-y-medios) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#43-t53--documentos-y-medios) | Hecha     |
| T5.4  | Menús, configuración y redirecciones                           | T3.5, T5.1           | Gestión de menús, contacto, footer, políticas y redirecciones                                | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#55-t54--menús-configuración-y-redirecciones) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#44-t54--menús-configuración-y-redirecciones) | Hecha     |
| T5.5  | Galerías, eventos, FAQ y participación                         | T3.5, T5.1           | CRUD de galerías, eventos, preguntas frecuentes y mecanismos de participación                | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#56-t55--galerías-eventos-faq-y-participación) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#45-t55--galerías-eventos-faq-y-participación) | Hecha     |
| T5.6  | Normatividad, contratación y convenios                         | T3.6, T5.1           | CRUD de normas, comentarios normativos, contratos, convenios y documentos contractuales      | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#57-t56--normatividad-contratación-y-convenios) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#46-t56--normatividad-contratación-y-convenios) | Hecha     |
| T5.7  | Planeación, presupuesto, informes, proyectos y datos abiertos  | T3.7, T5.1           | CRUD de planes, presupuestos, informes, proyectos, datasets y recursos                       | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#58-t57--planeación-presupuesto-informes-proyectos-y-datos-abiertos) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#47-t57--planeación-presupuesto-informes-proyectos-y-datasets) | Hecha     |
| T5.8  | Usuarios, roles y auditoría                                    | T3.2, T5.1           | CRUD de usuarios, roles, permisos y visor de auditoría                                       | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#59-t58--usuarios-roles-y-auditoría) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#48-t58--usuarios-roles-y-auditoría) | Hecha     |
| T5.9  | PQRSD bandeja y respuestas                                     | T3.11, T5.1          | Bandeja, asignación, respuesta, historial y control de plazos                                | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#510-t59--pqrsd-bandeja-y-respuestas) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#49-t59--pqrsd-bandeja-y-respuestas) | Hecha     |
| T5.10 | Reportes de cumplimiento                                       | T5.2, T5.3, T5.9     | Dashboard de Transparencia, vencimientos, enlaces rotos y PQRSD                              | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.spec.md#511-t510--reportes-de-cumplimiento-y-transparencia) | [fase-5-panel-administrativo](./.specs/fase-5/fase-5-panel-administrativo.plan.md#410-t510--reportes-y-transparencia) | Hecha     |

> Nota: la Fase 5 cuenta con los documentos maestros [Spec](./.specs/fase-5/fase-5-panel-administrativo.spec.md) y [Plan](./.specs/fase-5/fase-5-panel-administrativo.plan.md), que cubren T5.1 a T5.10.
> Nota: T5.1 se implementó y validó el 21/11/2026; evidencia en [T5.1-validacion](./.specs/fase-5/T5.1-validacion.md).
> Nota: T5.2 se implementó y validó el 21/11/2026; evidencia en [T5.2-validacion](./.specs/fase-5/T5.2-validacion.md).
> Nota: T5.3 se implementó y validó el 21/11/2026; evidencia en [T5.3-validacion](./.specs/fase-5/T5.3-validacion.md).
> Nota: T5.4 se implementó y validó el 21/11/2026; evidencia en [T5.4-validacion](./.specs/fase-5/T5.4-validacion.md).
> Nota: T5.5 se implementó y validó el 21/11/2026; evidencia en [T5.5-validacion](./.specs/fase-5/T5.5-validacion.md).
> Nota: T5.6 se implementó y validó el 21/11/2026; evidencia en [T5.6-validacion](./.specs/fase-5/T5.6-validacion.md).
> Nota: T5.7 se implementó y validó el 21/11/2026; evidencia en [T5.7-validacion](./.specs/fase-5/T5.7-validacion.md).
> Nota: T5.8 se implementó y validó el 21/11/2026; evidencia en [T5.8-validacion](./.specs/fase-5/T5.8-validacion.md).
> Nota: T5.9 se implementó y validó el 21/11/2026; evidencia en [T5.9-validacion](./.specs/fase-5/T5.9-validacion.md).
> Nota: T5.10 se implementó y validó el 21/11/2026; evidencia en [T5.10-validacion](./.specs/fase-5/T5.10-validacion.md). Con esta tarea queda completa la implementación de T5.1 a T5.10; la validación manual global sigue pendiente.

**Cierre de fase:** un editor puede operar todo el contenido, la bandeja PQRSD, los usuarios y los reportes sin intervención técnica.

### Fase 6 — Migración

| ID   | Tarea                                                  | Depende de                     | Entregable                                                                                           | Spec      | Plan      | Estado    |
| :--- | :----------------------------------------------------- | :----------------------------- | :--------------------------------------------------------------------------------------------------- | :-------- | :-------- | :-------- |
| T6.1 | Inventario y extracción                                | T0.2                           | Scripts y datos extraídos de WordPress y del sistema PQR                                              | Pendiente | Pendiente | Pendiente |
| T6.2 | Importación de contenido                               | T3.3 a T3.7, T6.1, T2.2, T2.3 | Importador, mapeo de secciones y metadatos                                                           | Pendiente | Pendiente | Pendiente |
| T6.3 | Remediación documental                                 | T3.3, T6.2                     | OCR, PDF etiquetado, alternativas HTML y checklist de accesibilidad                                  | Pendiente | Pendiente | Pendiente |
| T6.4 | Redirecciones 301, validación de enlaces y sitemap     | T4.15, T6.2                    | Mapa 301, validación de enlaces, fechas y duplicados                                                 | Pendiente | Pendiente | Pendiente |
| T6.5 | Histórico PQRSD                                        | T3.10, T3.11, T6.2             | Migración del histórico disponible o archivo de consulta del sistema anterior                        | Pendiente | Pendiente | Pendiente |
| T6.6 | Aprobación de contenido y ensayo de corte              | T6.2 a T6.5                    | Acta de aprobación por sección, ensayo de corte y plan de rollback                                   | No aplica | No aplica | Pendiente |

**Cierre de fase:** contenido legacy migrado, documentos prioritarios accesibles, sin enlaces públicos rotos y corte ensayado.

### Fase 7 — QA y cumplimiento

| ID   | Tarea                              | Depende de          | Entregable                                                                                   | Spec      | Plan      | Estado    |
| :--- | :--------------------------------- | :------------------ | :------------------------------------------------------------------------------------------- | :-------- | :-------- | :-------- |
| T7.1 | Accesibilidad                      | Fases 4, 5 y 6      | Auditoría axe, pruebas manuales, correcciones e informe WCAG 2.1 AA                          | Pendiente | Pendiente | Pendiente |
| T7.2 | Seguridad                          | Fases 3, 5 y 6      | SAST, DAST, cabeceras, dependencias e informe de hallazgos                                   | Pendiente | Pendiente | Pendiente |
| T7.3 | Rendimiento y SEO                  | Fase 4              | Lighthouse, Core Web Vitals, sitemap y metadatos                                             | Pendiente | Pendiente | Pendiente |
| T7.4 | Checklist de la Resolución 1519    | Fases 4, 5 y 6      | Checklist completo, evidencias y firmas                                                      | Pendiente | Pendiente | Pendiente |
| T7.5 | E2E y regresión                    | Fases 4, 5 y 6      | Suite Playwright y pruebas de humo de flujos críticos                                        | Pendiente | Pendiente | Pendiente |

**Cierre de fase:** sin hallazgos críticos de accesibilidad o seguridad y checklist normativo firmado.

### Fase 8 — Despliegue y entrega

| ID   | Tarea                                                  | Depende de          | Entregable                                                                                                   | Spec      | Plan      | Estado    |
| :--- | :----------------------------------------------------- | :------------------ | :----------------------------------------------------------------------------------------------------------- | :-------- | :-------- | :-------- |
| T8.1 | Dockerfiles y Compose de referencia                    | Fases 3, 4 y 5      | `apps/web/Dockerfile`, `apps/api/Dockerfile` y `apps/api/docker-compose.yml` para API y worker | Pendiente | Pendiente | Pendiente |
| T8.2 | Variables, healthchecks y migraciones                  | T8.1                | `.env.example`, healthchecks y comando de migración documentado                                              | Pendiente | Pendiente | Pendiente |
| T8.3 | README, runbook y plan de rollback                     | T8.1, T8.2          | Documentación de build, arranque, migraciones, despliegue y rollback                                         | Pendiente | Pendiente | Pendiente |
| T8.4 | Smoke tests locales y capacitación                     | T8.2, T8.3          | Pruebas de humo local y sesión de transferencia al equipo                                                    | Pendiente | Pendiente | Pendiente |
| T8.5 | Preparación del entorno de producción                  | T8.3, Fase 7        | Acceso temporal a Dokploy/VPS, dominios, TLS, secretos y respaldo previo coordinados con la entidad          | No aplica | No aplica | Pendiente |
| T8.6 | Despliegue inicial y migraciones en producción         | T8.5                | Despliegue de API, worker y frontend; migraciones y verificación de healthchecks                             | No aplica | No aplica | Pendiente |
| T8.7 | Verificación post-despliegue y rollback                | T8.6                | Smoke tests en producción, cabeceras, TLS, redirecciones y rollback probado                                  | No aplica | No aplica | Pendiente |
| T8.8 | Transferencia operativa, monitoreo y respaldo          | T8.7                | Runbook de operación, monitoreo, respaldo y capacitación final                                               | No aplica | No aplica | Pendiente |

> Nota: el desarrollo acompaña el despliegue inicial, la configuración de TLS/DNS y la verificación en producción. La operación continua, backups, red privada y monitoreo quedan a cargo de la entidad.

**Cierre de fase:** artefactos de entrega listos, despliegue inicial verificado y equipo de la entidad capacitado.

## 6. Secuencia recomendada

1. Fase 0.
2. Fase 1 completa; puede iniciarse la Fase 2.
3. Fase 2.
4. Fase 3.
5. Fase 4.
6. Fase 5.
7. Fase 6.
8. Fase 7.
9. Fase 8.

La extracción de T6.1 puede adelantarse en paralelo desde la Fase 3 si el usuario lo autoriza; la importación y el corte no se adelantan.

## 7. Mapeo de IDs — reorganización del 20/11/2026

| ID anterior | ID nuevo                 |
| :---------- | :----------------------- |
| T2.1        | T1.7                     |
| T2.2        | T2.1                     |
| T2.3        | T3.1                     |
| T2.4        | T3.12                    |
| T2.5        | T3.9                     |
| T2.6        | T3.3                     |
| T2.7        | T3.13                    |
| T3.1        | T4.1                     |
| T3.2        | T4.2                     |
| T3.3        | T4.3                     |
| T3.4        | T4.4                     |
| T3.5        | T4.5                     |
| T4.1        | T4.6                     |
| T4.2        | T4.7                     |
| T4.3        | T4.8                     |
| T4.4        | T4.9                     |
| T4.5        | T4.10                    |
| T4.6        | T4.11                    |
| T4.7        | T4.12                    |
| T4.8        | T4.13                    |
| T4.9        | T4.15                    |
| T5.1        | T5.1                     |
| T5.2        | T5.2                     |
| T5.3        | T5.3                     |
| T5.4        | T5.4                     |
| T5.5        | T5.8                     |
| T5.6        | T5.10                    |
| T6.1        | T2.4, T3.10 y T3.11      |
| T6.2        | T3.10                    |
| T6.3        | T4.14                    |
| T6.4        | T5.9                     |
| T6.5        | T3.9, T3.11 y T5.9       |
| T7.1        | T6.1                     |
| T7.2        | T6.2                     |
| T7.3        | T6.3                     |
| T7.4        | T6.4                     |
| T8.1        | T7.1                     |
| T8.2        | T7.2                     |
| T8.3        | T7.3                     |
| T8.4        | T7.4                     |
| T8.5        | T7.5                     |
| T9.1        | T8.1                     |
| T9.2        | T8.2                     |
| T9.3        | T8.3                     |
| T9.4        | T8.4 y T8.5 a T8.8       |

## 8. Reglas de actualización

- Al iniciar una tarea, cambiar su estado a `En curso`.
- Al crear su spec, reemplazar `Pendiente` por el enlace a la spec.
- Al crear su plan, reemplazar `Pendiente` por el enlace al plan.
- Al terminar, cambiar el estado a `Hecha`.
- Si una tarea se bloquea, indicar la causa en una línea debajo de la tabla de la fase.
- No crear specs ni planes sin orden explícita del usuario.
