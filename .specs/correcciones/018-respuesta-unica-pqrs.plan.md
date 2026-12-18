# Plan de Implementación: 018 — Respuesta pública única en PQRSD

**Espec de referencia:** `.specs/correcciones/018-respuesta-unica-pqrs.spec.md`

## 1. Arquitectura Técnica y Stack

- **Stack:** Express 5, Drizzle ORM, PostgreSQL, Zod, Next.js App Router, React y Vitest.
- **Backend:** `apps/api/src/modules/pqrsd/pqrsd-admin.service.ts`
  - En `createMessage`, después de rechazar PQRSD cerradas, validar si `input.visibility === 'public'`.
  - Rechazar con `AppError('CONFLICT', 'La PQRSD ya tiene una respuesta pública registrada.')` cuando `row.status === 'respondida'` o `repository.hasPublicResponse(id)` sea verdadero.
  - Mantener el flujo de la primera respuesta: transición a `respondida`, `respondedAt`, notificación `pqrsd.response` y auditoría.
  - Mantener sin cambios el camino de notas internas.
- **Frontend:** `apps/web/src/features/admin/pqrsd/pqrsd-message-forms.tsx`
  - Mantener el cálculo de `hasPublicResponse` sobre mensajes públicos salientes.
  - Calcular `canRespondPublicly` solo cuando no exista respuesta pública y el estado permita transición a `respondida`.
  - Renderizar tres alternativas: aviso de respuesta ya registrada, formulario de respuesta pública o aviso de que aún no se puede responder.
  - Mantener el formulario de nota interna fuera de esas condiciones mientras la PQRSD no esté cerrada.
  - Simplificar el toast de respuesta pública para indicar que la PQRSD quedó marcada como respondida.
- **Datos:** sin migraciones; los registros históricos se conservan.
- **Pruebas:**
  - `apps/api/src/modules/pqrsd/pqrsd-admin.service.test.ts`.
  - `apps/api/src/modules/pqrsd/pqrsd-admin.integration.test.ts`.
  - `apps/web/src/features/admin/pqrsd/pqrsd-message-forms.test.tsx`.

## 2. Contratos de Datos y Esquemas

Sin cambios. Se reutilizan:

- `pqrsdAdminMessageInputSchema` y `pqrsdAdminDetailResponseSchema`.
- `hasPublicResponse(id)` del repositorio PQRSD, que consulta mensajes salientes con visibilidad pública.
- `AppError('CONFLICT', ...)` para el rechazo de la segunda respuesta pública.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de `PqrsdMessageForms`:**
  - `PqrsdMessageForms`
    - `Alert` “Respuesta pública registrada” cuando `hasPublicResponse` es verdadero.
    - `form` “Respuesta pública” cuando no hay respuesta y el estado permite transición.
    - `Alert` “Aún no puedes responder públicamente” para estados sin transición habilitada.
    - `form` “Nota interna” siempre visible mientras el estado no sea `cerrada`.
- **Manejo de la Matriz de Estados:**
  - `Idle / Sin respuesta`: formulario público disponible según estado.
  - `Respondida`: aviso de respuesta registrada, sin formulario público, con nota interna disponible.
  - `Cerrada`: aviso existente que bloquea respuestas y notas.
  - `Error`: el mensaje de error de la API se muestra en el formulario correspondiente y se conserva el texto.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Archivo que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01, RF-11** | `pqrsd-admin.service.ts` | Validación con `hasPublicResponse`/estado y rechazo `CONFLICT` antes de crear el mensaje. |
| **RF-02, RF-06** | `pqrsd-admin.service.ts`, `pqrsd-message-forms.tsx` | Camino de notas internas sin cambios y formulario visible hasta el cierre. |
| **RF-03, RF-14** | `pqrsd-admin.service.ts`, consulta pública | Sin migración ni modificación de mensajes históricos. |
| **RF-04** | `pqrsd-admin.service.ts` | Flujo existente de primera respuesta con transición, notificación y auditoría. |
| **RF-05** | `pqrsd-admin.service.ts` | `AppError('CONFLICT', 'La PQRSD ya tiene una respuesta pública registrada.')`. |
| **RF-07, RF-10** | `pqrsd-admin.service.ts`, `pqrsd-message-forms.tsx` | Cierre existente y bloqueo por estado `cerrada` sin cambios. |
| **RF-08, RF-09** | `pqrsd-message-forms.tsx` | Condición `hasPublicResponse` para ocultar el formulario y mostrar aviso. |
| **RF-12** | `pqrsd-message-forms.tsx` | Estado de error existente conserva el texto del mensaje. |
| **RF-13** | `pqrsd-admin.service.ts` | Validación existente de PQRSD cerrada se mantiene primero. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Backend — servicio administrativo**
  - [x] Añadir el rechazo de segunda respuesta pública en `createMessage` con `AppError('CONFLICT', ...)`.
  - [x] Verificar que la primera respuesta mantiene transición, notificación y auditoría.
  - [x] Mantener notas internas y cierre sin cambios.

- [x] **Fase 2: Frontend — formulario de mensajes**
  - [x] Ajustar `canRespondPublicly` para requerir ausencia de respuesta pública.
  - [x] Renderizar el aviso “Esta PQRSD ya tiene una respuesta pública registrada. Puedes agregar notas internas o cerrarla.” cuando ya exista respuesta.
  - [x] Mantener el formulario de nota interna disponible hasta el cierre.

- [x] **Fase 3: Pruebas**
  - [x] Actualizar la prueba unitaria del servicio para esperar `CONFLICT` en la segunda respuesta pública.
  - [x] Añadir la validación de segunda respuesta pública en la prueba de integración y verificar notificación única.
  - [x] Añadir prueba de UI para PQRSD con respuesta pública: sin formulario público, aviso visible y nota interna disponible.

- [x] **Fase 4: Verificación**
  - [x] Ejecutar lint, typecheck y pruebas unitarias e integración de API.
  - [x] Ejecutar lint, typecheck, pruebas y build de web.
  - [x] Validar todos los criterios de aceptación de la spec.
