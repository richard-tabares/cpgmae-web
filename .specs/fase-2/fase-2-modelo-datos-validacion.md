# Validación Fase 2 — Modelo de datos completo

**Fecha:** 20/11/2026.
**Spec:** [fase-2-modelo-datos](./fase-2-modelo-datos.spec.md).
**Plan:** [fase-2-modelo-datos](./fase-2-modelo-datos.plan.md).
**Entorno:** Node.js 24, pnpm 12.18.0, PostgreSQL 18 Alpine en `localhost:5434`.

## 1. Resultado

La Fase 2 quedó implementada y validada. El esquema cubre revisión de T2.1, contenido, información misional, PQRSD, búsqueda, integridad y catálogos. Se aplicaron las migraciones `0003` a `0006`, se sembraron catálogos y fixtures idempotentes, y las suites unitarias, de integración, lint, typecheck, cobertura y build quedaron en verde. No se creó commit ni push.

## 2. Comandos ejecutados

| Comando | Resultado |
| :--- | :--- |
| `pnpm --filter @cpgmae/api db:migrate` | `0003` a `0006` aplicadas en `cpgmae_dev`. |
| `pnpm --filter @cpgmae/api db:seed` | 1 rol, 1 permiso, 1 asignación, 10 secciones y 12 configuraciones. |
| `pnpm --filter @cpgmae/api db:seed:fixtures` | 55 filas de fixtures en desarrollo. |
| `pnpm --filter @cpgmae/api db:seed:fixtures` (segunda vez) | Mismos conteos; idempotente. |
| `NODE_ENV=production pnpm --filter @cpgmae/api db:seed:fixtures` | Rechazado con código 1: los fixtures no se siembran en producción. |
| `pnpm --filter @cpgmae/api db:generate` | Sin cambios de esquema. |
| `pnpm --filter @cpgmae/api test` | 24 archivos y 114 pruebas correctas. |
| `pnpm --filter @cpgmae/api test:integration` | 8 archivos y 36 pruebas correctas contra `cpgmae_test`. |
| `pnpm lint` | 9 tareas correctas. |
| `pnpm typecheck` | 7 tareas correctas. |
| `pnpm test:coverage` | Cobertura global: 94.29 % sentencias, 84.38 % ramas, 99.5 % funciones y 94.78 % líneas. |
| `pnpm build` | 10 tareas correctas; API y web compilan. |

## 3. Esquema implementado

Tablas nuevas: 39. Total del esquema: 50 tablas.

Migraciones:

- `0003_content_schema.sql`: `media`, documentos y versiones, páginas, noticias, taxonomías, galerías, menús, redirecciones, configuración, eventos y FAQ; triggers `set_updated_at`.
- `0004_mission_schema.sql`: normas, comentarios normativos, contratos, documentos contractuales, proyectos, planes, informes, presupuestos, rubros, Transparencia y datasets; triggers `set_updated_at`.
- `0005_pqrsd_schema.sql`: solicitudes, mensajes, adjuntos, historial, asignaciones, reportes y secuencia anual; triggers `set_updated_at`.
- `0006_search_integrity.sql`: `pg_trgm`, `unaccent`, `immutable_unaccent`, `url_registry`, `search_documents`, índices GIN y trgm, triggers de URL canónica y sincronización de búsqueda.

## 4. Verificado

- UUID v7 en claves primarias de recursos.
- Slugs únicos por tipo con índice parcial sobre `deleted_at`.
- URL canónica global única entre contenido y redirecciones.
- Borrado lógico conserva filas y retira el contenido de `search_documents`.
- La URL de un contenido eliminado lógicamente no se reutiliza.
- Noticias con varias categorías y etiquetas.
- Documentos con múltiples versiones y versión repetida rechazada.
- Rubros repetidos por presupuesto rechazados.
- Recursos de dataset sin archivo ni enlace rechazados.
- Relaciones de Transparencia sin duplicados y polimórficas.
- Radicado PQRSD único y cierre con fecha obligatoria.
- `updated_at` cambia en las tablas nuevas.
- Búsqueda full-text en español con `tsvector`, `pg_trgm` y `unaccent`.

## 5. Catálogos y fixtures

- Rol `admin` y permiso `system:all` sin cambios.
- 10 secciones de Transparencia con código, orden y base legal; la sección tributaria queda como no aplicable con justificación.
- 12 configuraciones iniciales, incluida `pqrsd.retention_years = 5`.
- Fixtures de contenido, misional y PQRSD solo en desarrollo y pruebas.
- El seed es idempotente por clave natural o identificador determinista.

## 6. Alcance respetado

- No se implementaron endpoints de negocio, autenticación, carga de archivos, correo ni jobs.
- No se modificaron las tablas de autenticación, seguridad ni auditoría de T2.1.
- No se creó commit ni push.

## 7. Pendientes para fases posteriores

- T3.4 debe crear la redirección 301 cuando cambie el slug de un contenido; el esquema ya reserva la URL anterior.
- T3.4 y T3.8 deben completar la sincronización de categorías y etiquetas de noticias en `search_documents`; el trigger actual indexa el cuerpo y deja `tags` en nulo.
- T3.9 debe implementar la anonimización y purga de PQRSD según `pqrsd.retention_years`.
- La entidad debe confirmar la retención PQRSD, la semántica final de `norm_comments` y la inclusión de eventos, FAQ y datasets en la búsqueda global.
