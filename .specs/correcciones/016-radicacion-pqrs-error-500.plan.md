# Plan de Implementación: 016 — Radicación PQRS sin error 500 y formatos de adjuntos consistentes

**Espec de referencia:** `.specs/correcciones/016-radicacion-pqrs-error-500.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Express 5, Drizzle ORM, PostgreSQL 18, Zod, Next.js App Router, React y Vitest.
- **Causa raíz:**
  - `pqrsd_sequences.last_value` puede quedar por debajo del mayor radicado existente del año.
  - `createSubmission` incrementaba `last_value` sin reconciliarlo con los radicados existentes y chocaba con el índice único de `radicado`, generando un 500.
  - `seed-fixtures` fijaba `lastValue: 1` al re-ejecutarse, provocando el desfase.
  - El formulario público permitía DOCX, XLSX y WEBP aunque la API solo acepta PDF, JPG y PNG.
- **Backend – secuencia:**
  - `apps/api/src/core/pqrsd/radicado.ts`: añadir `radicadoPrefix(year)` para centralizar el prefijo `PQRSD-YYYY-`.
  - `apps/api/src/modules/pqrsd/pqrsd-sequence.ts`: expresión SQL reutilizable `maxRadicadoSequence(column, year)` que obtiene el máximo consecutivo numérico existente del año.
  - `apps/api/src/modules/pqrsd/pqrsd.repository.ts`: dentro de la transacción de `createSubmission`, consultar el máximo existente del año y hacer upsert de la secuencia con `greatest(last_value + 1, max_existente + 1)`, sin reintentos automáticos.
- **Backend – fixtures:**
  - `apps/api/src/db/seed/seed-fixtures.ts`: calcular el valor de secuencia desde el máximo radicado existente del año y actualizar con `greatest(last_value, max_existente)`, nunca con un valor fijo menor.
- **Frontend:**
  - `apps/web/src/features/pqrsd/pqrsd-form.tsx`: restringir extensiones a `pdf`, `jpg`, `jpeg`, `png`; actualizar `accept`, texto de ayuda y mensaje de error.
- **Pruebas:**
  - `apps/api/src/modules/pqrsd/pqrsd.integration.test.ts`: radicación con secuencia desincronizada y radicado existente.
  - `apps/api/src/modules/pqrsd/pqrsd-public.service.test.ts`: rechazo de WEBP.
  - `apps/web/src/features/pqrsd/pqrsd-form.test.tsx`: formatos permitidos, texto de ayuda y rechazo de DOCX.

## 2. Contratos de Datos y Esquemas

No se crean contratos ni esquemas nuevos. Se conservan:

- `pqrsdSubmissionSchema` y `pqrsdReceiptResponseSchema` de `packages/contracts/src/pqrsd/index.ts`.
- Formato de radicado `PQRSD-YYYY-NNNNNN` definido en `formatRadicado`.
- Reglas de adjuntos de la API: PDF (`application/pdf`), JPG/JPEG (`image/jpeg`) y PNG (`image/png`), máximo 3 archivos de 10 MB.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `PqrsdForm`
    - `input type="file"` con `accept=".pdf,.jpg,.jpeg,.png"`
    - Texto de ayuda actualizado
    - Lista de archivos seleccionados
    - Mensaje de error de validación de adjuntos
- **Manejo de la Matriz de Estados:**
  - `Idle`: formulario con texto de ayuda de formatos permitidos.
  - `Sending`: sin cambios.
  - `Success`: acuse con radicado y código de consulta.
  - `Error`: mensaje “Solo se permiten PDF, JPG o PNG.” para archivos no permitidos.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-02, RF-07, RF-11, RF-13** | `pqrsd-sequence.ts`, `pqrsd.repository.ts` | Consulta del máximo consecutivo existente y upsert con `greatest(last_value + 1, max_existente + 1)`. |
| **RF-08** | `seed-fixtures.ts` | Secuencia calculada desde radicados existentes y actualizada con `greatest(last_value, max_existente)`. |
| **RF-03, RF-05, RF-12** | `pqrsd-public.service.ts`, `pqrsd-public.service.test.ts` | Validación existente de MIME permitido y prueba de rechazo de WEBP. |
| **RF-04, RF-06, RF-09, RF-10** | `pqrsd-form.tsx`, `pqrsd-form.test.tsx` | Lista de extensiones, `accept`, texto de ayuda y mensaje de error actualizados. |
| **RF-14** | `pqrsd-form.tsx`, `pqrsd.integration.test.ts` | Adjuntos opcionales; radicación sin archivos cubierta por pruebas existentes. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Secuencia de radicación**
  - [x] Añadir `radicadoPrefix` en `apps/api/src/core/pqrsd/radicado.ts`.
  - [x] Crear `maxRadicadoSequence` en `apps/api/src/modules/pqrsd/pqrsd-sequence.ts`.
  - [x] Reconciliar la secuencia dentro de `createSubmission` en `pqrsd.repository.ts` sin reintentos.

- [x] **Fase 2: Sembrado de fixtures**
  - [x] Ajustar `seed-fixtures.ts` para calcular la secuencia desde los radicados existentes y no retroceder.

- [x] **Fase 3: Formatos de adjuntos en frontend**
  - [x] Restringir extensiones a PDF, JPG/JPEG y PNG en `pqrsd-form.tsx`.
  - [x] Actualizar `accept`, texto de ayuda y mensaje de error.

- [x] **Fase 4: Pruebas**
  - [x] Añadir prueba de integración de secuencia desincronizada en `pqrsd.integration.test.ts`.
  - [x] Añadir prueba de rechazo de WEBP en `pqrsd-public.service.test.ts`.
  - [x] Crear `pqrsd-form.test.tsx` para formatos y validación de adjuntos.
  - [x] Añadir prueba de integración de reconciliación de la secuencia usada por el sembrado de fixtures.

- [x] **Fase 5: Verificación**
  - [x] Ejecutar lint y typecheck de API y web.
  - [x] Ejecutar pruebas unitarias y de integración de API y pruebas de web.
  - [x] Ejecutar build de API y web.
