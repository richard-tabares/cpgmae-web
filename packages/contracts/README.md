# @cpgmae/contracts

Contratos compartidos entre el frontend y la API de CPGMAE. Este paquete contiene esquemas de validación, tipos inferidos, envelopes, paginación, códigos de error, UUID y fechas. No contiene lógica de negocio ni acceso a datos.

## Puntos de entrada

| Entrada                          | Contenido                                              |
| :------------------------------- | :----------------------------------------------------- |
| `@cpgmae/contracts`              | Reexporta los contratos comunes.                       |
| `@cpgmae/contracts/common`       | Envelopes, errores, health, paginación y primitivas.   |
| `@cpgmae/contracts/auth`         | Contratos de usuario, sesión y `/api/v1/auth/me`.      |
| `@cpgmae/contracts/content`      | Reservado para páginas, noticias, medios y documentos. |
| `@cpgmae/contracts/transparency` | Reservado para las secciones de Transparencia.         |
| `@cpgmae/contracts/pqrsd`        | Reservado para PQRSD.                                  |

Los cuatro puntos de entrada de dominio están vacíos hasta que sus tareas los completen. No se crean DTO de negocio en T1.2.

## Respuesta exitosa

Toda respuesta con cuerpo usa un envelope:

```json
{
  "data": {},
  "meta": {}
}
```

- `data` puede ser objeto, arreglo o `null`.
- `meta` siempre es un objeto.
- Si el endpoint no aporta metadatos, `meta` es `{}`.
- Los listados usan metadatos de paginación.

## Paginación

Los listados usan `page`, `pageSize`, `total`, `totalPages` y, cuando aplique, `nextCursor`.

- `page` inicia en 1.
- `pageSize` inicia en 20 y su máximo es 100.
- `total` y `totalPages` son mayores o iguales que 0.
- `totalPages` es 0 cuando `total` es 0.
- `nextCursor` es opcional y puede ser `null`.
- La solicitud de paginación es estricta: rechaza campos desconocidos.

## Errores

Formato uniforme:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Descripción clara y en español",
    "details": {},
    "requestId": "identificador-de-la-solicitud"
  }
}
```

| Código                | Estado HTTP |
| :-------------------- | :---------- |
| `VALIDATION_ERROR`    | 400         |
| `UNAUTHORIZED`        | 401         |
| `FORBIDDEN`           | 403         |
| `NOT_FOUND`           | 404         |
| `CONFLICT`            | 409         |
| `PAYLOAD_TOO_LARGE`   | 413         |
| `RATE_LIMITED`        | 429         |
| `INTERNAL_ERROR`      | 500         |
| `SERVICE_UNAVAILABLE` | 503         |

- El catálogo es cerrado.
- `message` debe ser claro, estar en español y no exponer información interna.
- `requestId` es obligatorio y no vacío.
- `details` es opcional y su forma se define por endpoint.
- Los errores de validación usan `validationErrorDetailsSchema` con `{ issues: [{ path, message }] }`.

## Healthcheck

`healthResponseSchema` valida el envelope de `/api/health`:

```json
{
  "data": {
    "status": "ok",
    "service": "cpgmae-api",
    "version": "0.0.0",
    "uptimeSeconds": 42,
    "timestamp": "2026-11-19T12:00:00.000Z"
  },
  "meta": {}
}
```

- `uptimeSeconds` es un entero mayor o igual que cero.
- `timestamp` es ISO 8601 UTC con sufijo `Z`.

`readinessResponseSchema` valida el envelope de `/api/health/ready`:

```json
{
  "data": {
    "status": "ok",
    "service": "cpgmae-api",
    "version": "0.0.0",
    "timestamp": "2026-11-19T12:00:00.000Z",
    "checks": {
      "database": { "status": "ok", "latencyMs": 2 }
    }
  },
  "meta": {}
}
```

- El chequeo `database` es obligatorio.
- Se admiten chequeos futuros adicionales con el mismo formato.
- Un fallo de readiness usa `SERVICE_UNAVAILABLE` (503) y el formato uniforme de error.

## Autenticación

`authMeResponseSchema` valida `GET /api/v1/auth/me`:

```json
{
  "data": {
    "user": {
      "id": "123e4567-e89b-42d3-a456-426614174000",
      "name": "Administrador",
      "email": "admin@example.com",
      "emailVerified": true,
      "image": null,
      "twoFactorEnabled": true
    },
    "session": {
      "id": "223e4567-e89b-42d3-a456-426614174000",
      "createdAt": "2026-11-19T12:00:00.000Z",
      "expiresAt": "2026-11-19T20:00:00.000Z"
    },
    "roles": ["admin"],
    "permissions": ["system:all"],
    "mfaRequired": false
  },
  "meta": {}
}
```

- No se expone el token de sesión.
- `roles` y `permissions` son arreglos de cadenas no vacías.

## UUID y fechas

- Los identificadores son cadenas con formato UUID.
- Las fechas y marcas de tiempo son ISO 8601 en UTC con sufijo `Z`.
- Las fechas con offset distinto de `Z` y las fechas locales se rechazan.

## Validación

- Los esquemas de solicitud usan `.strict()` y rechazan campos desconocidos.
- Los esquemas de respuesta ignoran campos desconocidos.
- Los campos obligatorios faltantes o con tipo incorrecto invalidan el valor.
- Los cuerpos no deben contener credenciales ni tokens.
- No se admite `any`; se usa `unknown` con validación.

## Ejemplos

```ts
import { z } from 'zod'
import {
  createItemEnvelopeSchema,
  createListEnvelopeSchema,
  uuidSchema,
} from '@cpgmae/contracts/common'

const documentSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
})

const itemEnvelope = createItemEnvelopeSchema(documentSchema)
const listEnvelope = createListEnvelopeSchema(documentSchema)

itemEnvelope.parse({
  data: { id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301', title: 'Documento' },
  meta: {},
})

listEnvelope.parse({
  data: [],
  meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
})
```

## Versionado y cambios

- El catálogo y los esquemas se versionan con el SemVer del paquete.
- Un código de error nuevo o un cambio incompatible exige actualizar frontend y API en el mismo cambio.
- Un cambio de contrato debe reflejarse primero en la especificación y luego en este paquete.
- El documento OpenAPI se publica en `/api/openapi.json` desde T3.13 y se genera a partir de estos esquemas.
