# Constitución técnica del proyecto CPGMAE

> Reglas globales de arquitectura, desarrollo, accesibilidad, seguridad y entrega para el rediseño del sitio web de CPGMAE.
> Fuente funcional: `Sitio Web.md`.
> Alcance: portal público y panel administrativo.
> Gobernanza: no se crean especificaciones, planes ni documentos equivalentes sin orden explícita del usuario.

## 1. Principios no negociables

1. El cumplimiento de la Resolución 1519 de 2020 es un requisito de aceptación, no una mejora opcional.
2. Toda página y componente debe cumplir WCAG 2.1 AA.
3. La información pública obligatoria tiene una única fuente canónica en Transparencia.
4. No se elimina físicamente información publicada; se marca como eliminada lógicamente y se conserva para auditoría.
5. La seguridad y la privacidad se implementan por defecto.
6. El contenido debe ser claro, fechado, accesible y descargable en formatos abiertos.
7. El sitio debe funcionar en dispositivos de gama baja y conexiones lentas.

## 2. Stack obligatorio

### Monorepo

- Node.js 24 LTS y pnpm 12 fijados con `engines`, `packageManager` y `.nvmrc`.
- pnpm workspaces y Turborepo.
- `apps/web`: frontend Next.js con App Router.
- `apps/api`: backend Node.js con Express 5.
- `packages/contracts`: esquemas Zod, DTOs y errores compartidos.
- `packages/api-client`: cliente HTTP tipado.
- `packages/config`: ESLint, TypeScript y Prettier compartidos.

### Frontend

- Next.js con App Router.
- TypeScript en modo estricto.
- React.
- Tailwind CSS.
- lucide-react.
- Motion.
- zustand.
- Zod para formularios, importando contratos compartidos.

### Backend

- Node.js con TypeScript en modo estricto.
- Express 5.
- Zod.
- Drizzle ORM y Drizzle Kit.
- PostgreSQL 16 o superior.
- Better Auth.
- pg-boss.
- Resend para correo transaccional; sin SMTP ni Nodemailer.
- pg como driver de PostgreSQL.
- helmet.
- express-rate-limit.
- multer.
- Protección CSRF.
- pino para logs estructurados.

### Entrega para despliegue

- Dockerfiles para `apps/web` y `apps/api`.
- Docker Compose de referencia para API y worker.
- Variables de entorno documentadas en `.env.example`.
- Healthchecks de API y worker.
- Ruta esperada: `/` para el frontend y `/api` para la API en el mismo dominio.
- Volumen persistente para archivos, configurable con `UPLOAD_DIR`.
- Migraciones con Drizzle Kit y comando documentado.
- CI administrado por el usuario, con lint, typecheck, pruebas y build; el repositorio entrega los scripts locales correspondientes.
- El despliegue inicial se acompaña; la operación continua, backups, red privada y monitoreo de infraestructura quedan a cargo de la entidad.

No se incorporan librerías de componentes que impongan estilos o comportamiento inaccesible. Los componentes se construyen con HTML semántico, Tailwind y patrones WAI-ARIA.

## 3. Arquitectura

### Monorepo

- El frontend vive en `apps/web`.
- El backend vive en `apps/api`.
- Los contratos compartidos viven en `packages/contracts`.
- El cliente HTTP tipado vive en `packages/api-client`.
- La configuración compartida vive en `packages/config`.
- Frontend y backend se despliegan por separado.
- El frontend no accede a PostgreSQL ni importa Drizzle.
- La API es dueña de la base de datos, autenticación, archivos, colas y reglas de negocio.

### Frontend

- El código público vive en `apps/web/src/app/(public)`.
- El panel administrativo vive en `apps/web/src/app/(admin)/gestion`.
- La lógica de presentación se organiza por features en `apps/web/src/features/[dominio]`.
- Los componentes compartidos viven en `apps/web/src/components`.
- Las utilidades transversales viven en `apps/web/src/lib`.
- No se crean rutas Next.js bajo `/api`; esa ruta pertenece al backend.
- Las páginas públicas se renderizan en servidor por defecto.
- Los Client Components se usan solo para interacción.
- Las mutaciones usan Server Actions o `packages/api-client`; no contienen reglas de negocio.
- Las rutas administrativas se protegen en servidor, pero la API valida permisos en cada endpoint.
- Las URLs canónicas se definen en una sola fuente de verdad.

### Backend

- El backend se organiza por módulos en `apps/api/src/modules/[dominio]`.
- Cada módulo tiene rutas, controlador, servicio, repositorio, esquemas, mapper y errores.
- Los controladores no acceden a Drizzle.
- Los repositorios no contienen reglas de negocio.
- La inyección de dependencias se resuelve en `apps/api/src/container.ts`.
- Las consultas se parametrizan con Drizzle; no se construye SQL con concatenación de cadenas.
- Los endpoints se versionan en `/api/v1`; Better Auth y salud quedan fuera del versionado.
- La API se monta en `/api` y asume mismo origen; el enrutamiento lo configura la entidad.
- Los contratos Zod se comparten con el frontend desde `packages/contracts`.

## 4. Convenciones de código

- Nombres de archivos y carpetas en kebab-case.
- Componentes React en PascalCase.
- Funciones y variables en camelCase.
- Tipos e interfaces en PascalCase.
- Esquemas Zod con sufijo `Schema`.
- Tipos inferidos con `z.infer<typeof schema>`.
- Prohibido `any`; usar tipos explícitos o `unknown` con validación.
- Funciones pequeñas y verificables.
- Errores de dominio tipados.
- No se agregan comentarios salvo que aporten contexto no evidente.
- No se dejan credenciales, tokens ni secretos en el repositorio.
- Variables de entorno validadas al iniciar la aplicación.
- Fechas almacenadas en UTC y presentadas en zona horaria de Colombia.
- Textos de interfaz centralizados para facilitar revisión de lenguaje claro.
- Errores de API con formato uniforme: código, mensaje, detalles y requestId.
- Paginación uniforme: página, tamaño, total y cursor cuando aplique.
- Nombres de endpoints en plural y verbos HTTP correctos.
- No se exponen detalles internos ni trazas en respuestas de producción.
- Los contratos compartidos son la fuente única de tipos y validaciones.
- El frontend no duplica reglas de negocio de la API.
- Las migraciones se revisan y se ejecutan de forma controlada.

## 5. Accesibilidad

- HTML semántico antes que roles ARIA.
- Un solo `h1` por página y jerarquía de encabezados sin saltos.
- Landmarks: header, nav, main, footer.
- Enlace de salto al contenido principal.
- Foco visible en todos los elementos interactivos.
- Navegación completa por teclado.
- Sin trampas de teclado.
- Texto alternativo obligatorio en imágenes informativas; cadenas vacías en imágenes decorativas.
- Contraste mínimo 4.5:1 para texto normal y 3:1 para texto grande y controles.
- Formularios con etiqueta visible, instrucciones, `aria-describedby` y mensajes de error asociados.
- Estados de carga, vacío, error y éxito anunciados con `aria-live`.
- Diálogos con manejo de foco y cierre con Escape.
- Tablas con `caption`, encabezados y alcance.
- Videos con subtítulos y transcripción.
- Respetar `prefers-reduced-motion`.
- Prohibido el movimiento automático sin control del usuario.
- Documentos PDF etiquetados, con OCR, idioma, título y orden de lectura.
- Pruebas obligatorias con teclado, lector de pantalla y zoom.

## 6. Seguridad

- HTTPS obligatorio; la entidad configura TLS, HSTS y redirección de HTTP a HTTPS.
- CSP con nonce para scripts.
- `X-Content-Type-Options: nosniff`.
- `X-Frame-Options: DENY` o CSP `frame-ancestors`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` restrictiva.
- Cookies de sesión con Secure, HttpOnly y SameSite.
- Better Auth con MFA para administradores.
- RBAC con mínimo privilegio.
- Rate limiting en login, búsqueda, PQRSD y API.
- CSRF en formularios sensibles.
- Validación de entrada en cliente y servidor.
- Sanitización del contenido enriquecido.
- Carga de archivos con validación de MIME, extensión, tamaño, firma binaria y controles de almacenamiento.
- Rutas administrativas ocultas y restringidas.
- Logs de auditoría inmutables.
- Errores genéricos en producción.
- Dependencias actualizadas y escaneadas.
- SAST, DAST y revisión de cabeceras antes de cada entrega mayor.
- Frontend y API comparten dominio para mantener cookies first-party.
- Better Auth se ejecuta en la API y protege `/api/auth/*`.
- Los secretos se configuran por variables de entorno y nunca en el repositorio.
- Rate limiting y bloqueo de fuerza bruta en la API.
- Validación de origen y CSRF en mutaciones sensibles.
- La API y la base de datos se despliegan en una red privada definida por la entidad.
- El hardening del host, los backups, la red privada y el monitoreo los gestiona la entidad.

## 7. Datos y contenido

- PostgreSQL es la fuente de verdad del contenido estructurado y es propiedad exclusiva de `apps/api`.
- El frontend no tiene credenciales ni acceso directo a la base de datos.
- Los archivos se almacenan fuera de la base de datos, en el volumen persistente provisto por la infraestructura y configurable con `UPLOAD_DIR`.
- Toda tabla incluye `created_at` y `updated_at`.
- Los documentos y noticias publicadas no se eliminan físicamente.
- Los documentos tienen versión, checksum y metadatos.
- Las noticias y páginas se publican directamente y se conservan mediante borrado lógico.
- Las URLs canónicas son únicas.
- Las redirecciones 301 se registran en base de datos.
- Los listados públicos se ordenan del más reciente al más antiguo.
- Cada documento muestra fecha de publicación y tipo.
- Los documentos obligatorios se asocian a una sección de Transparencia.
- Los datos personales de PQRSD se tratan conforme a la Ley 1581 de 2012.
- Los logs no contienen datos personales sensibles.

## 8. Pruebas

- Pruebas unitarias para esquemas Zod, utilidades, servicios y casos de uso.
- Pruebas de integración de la API con Supertest y una base de datos de prueba.
- Pruebas de contrato entre `packages/contracts` y los endpoints de la API.
- Pruebas E2E con Playwright para navegación, búsqueda, PQRSD, autenticación y panel administrativo.
- Pruebas de accesibilidad con axe-core en las rutas principales.
- Pruebas manuales con teclado y lector de pantalla.
- Validación HTML con W3C Nu HTML Checker.
- Validación CSS.
- Lighthouse CI con umbrales mínimos de accesibilidad, buenas prácticas y SEO.
- Pruebas de seguridad con OWASP ZAP y escaneo de dependencias.
- Smoke tests locales del contrato de entrega.
- Ninguna tarea se considera terminada sin pruebas y revisión.

## 9. Git e integración continua

- Estrategia de ramas `main` + `develop`.
- Ramas cortas por funcionalidad creadas desde `develop`.
- `main` recibe solo versiones estables provenientes de `develop`.
- Commits pequeños y descriptivos.
- No se crea ningún commit ni se hace push sin autorización explícita del usuario.
- Pull request con revisión y checklist.
- El CI lo administra el usuario directamente; el repositorio entrega scripts locales equivalentes de lint, typecheck, pruebas y build.
- No se incorporan workflows de CI al repositorio sin autorización explícita del usuario.
- El pipeline, cuando se configure, se ejecuta por aplicación afectada usando filtros del monorepo.
- No se entrega una versión si falla la validación local o el pipeline configurado.
- Migraciones revisadas antes de la entrega.
- Versionado semántico para releases.
- El despliegue inicial se acompaña; la operación continua la gestiona la entidad y el repositorio entrega artefactos y documentación.

## 10. Entrega para despliegue

- El desarrollo entrega Dockerfiles reproducibles para `apps/web` y `apps/api`.
- La API entrega un Docker Compose de referencia con `api` y `worker`.
- Las variables de entorno se documentan en `.env.example`, sin secretos.
- La API expone un healthcheck en `/api/health`.
- El frontend y la API asumen las rutas `/` y `/api` en el mismo dominio.
- Los uploads usan `UPLOAD_DIR` y un volumen persistente provisto por la entidad.
- Las migraciones se ejecutan con Drizzle Kit mediante un comando documentado.
- El README documenta build, arranque local, migraciones, healthchecks y variables.
- Contenedores sin privilegios y con límites de recursos cuando aplique.
- El desarrollo acompaña la configuración inicial de Dokploy, TLS y DNS; la operación continua, backups, red privada y monitoreo quedan a cargo de la entidad.
- La operación del VPS, el panel de Dokploy y los respaldos no forman parte del alcance de desarrollo.

## 11. Definición de terminado

Una tarea está terminada cuando:

1. Cumple el requisito funcional asociado.
2. Tiene validación Zod y manejo de errores.
3. Usa los contratos compartidos cuando cruza frontend y backend.
4. La API respeta la separación de capas y no filtra lógica al frontend.
5. Es accesible por teclado y lector de pantalla.
6. Tiene pruebas automatizadas o evidencia de prueba manual.
7. Pasa lint, typecheck y build en la aplicación afectada.
8. No introduce vulnerabilidades conocidas.
9. Tiene textos en español y lenguaje claro.
10. Está documentada cuando afecta el desarrollo o la entrega.
11. Los artefactos de entrega aplicables están actualizados.
12. Fue revisada por otra persona.
13. Cumple el checklist de la Resolución 1519 aplicable.
