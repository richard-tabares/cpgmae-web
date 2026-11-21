# @cpgmae/api-client

Cliente HTTP tipado para consumir la API de CPGMAE desde el navegador o desde el servidor. Valida las respuestas con los esquemas de `@cpgmae/contracts`, normaliza los errores y no contiene reglas de negocio.

## Creación

```ts
import { createApiClient } from '@cpgmae/api-client'

const client = createApiClient({ baseUrl: process.env.API_INTERNAL_URL })
```

### URL base

| Runtime   | `baseUrl`           | Resultado               |
| :-------- | :------------------ | :---------------------- |
| Navegador | Omitida             | `/api/v1`               |
| Navegador | Relativa o absoluta | Se usa tal cual         |
| Servidor  | Omitida             | `ConfigurationApiError` |
| Servidor  | Relativa            | `ConfigurationApiError` |
| Servidor  | Absoluta            | Se usa tal cual         |

- La URL base incluye el prefijo `/api/v1`.
- En producción, el ejemplo es `https://centroprovincialnordeste.com.co/api/v1`.
- En local, el ejemplo es `http://localhost:3001/api/v1`.
- La URL base no se fija en el código; la app la provee mediante `API_INTERNAL_URL` o el valor que defina la entidad.

## Uso

```ts
import { createListEnvelopeSchema } from '@cpgmae/contracts/common'
import { z } from 'zod'

const itemSchema = z.object({ id: z.uuid(), name: z.string() })
const listEnvelope = createListEnvelopeSchema(itemSchema)

const response = await client.get('/items', listEnvelope)
```

Métodos disponibles:

- `get(path, schema, options)`.
- `post(path, json, schema, options)`.
- `put(path, json, schema, options)`.
- `patch(path, json, schema, options)`.
- `delete(path, schema, options)`.
- `request({ method, path, schema, ... })`.

El `schema` valida el cuerpo completo de la respuesta, normalmente un envelope de `@cpgmae/contracts`. Si la API responde 204, el cliente devuelve `null` sin validar cuerpo.

## Opciones

| Opción           | Valor por defecto      | Descripción                                       |
| :--------------- | :--------------------- | :------------------------------------------------ |
| `baseUrl`        | `/api/v1` en navegador | URL base de la API, con `/api/v1`.                |
| `timeoutMs`      | `10000`                | Tiempo máximo de la solicitud.                    |
| `fetch`          | `globalThis.fetch`     | Implementación de fetch inyectable.               |
| `defaultHeaders` | `{}`                   | Cabeceras adicionales para todas las solicitudes. |

## Timeout y cancelación

```ts
const controller = new AbortController()

const promise = client.get('/items', listEnvelope, {
  signal: controller.signal,
})

controller.abort()
```

- El cliente respeta la señal externa.
- Si se supera `timeoutMs`, la solicitud se cancela y produce `TimeoutApiError`.
- No hay reintentos automáticos.

## Errores

| Clase                   | `code`                               | Disparador                                                                |
| :---------------------- | :----------------------------------- | :------------------------------------------------------------------------ |
| `HttpApiError`          | Código de `@cpgmae/contracts/common` | Error uniforme válido de la API.                                          |
| `ContractApiError`      | `CONTRACT_ERROR`                     | JSON inválido, esquema incumplido, error malformado o código desconocido. |
| `NetworkApiError`       | `NETWORK_ERROR`                      | Fallo de conexión.                                                        |
| `TimeoutApiError`       | `TIMEOUT`                            | Se superó el tiempo límite.                                               |
| `AbortApiError`         | `ABORTED`                            | La señal externa fue cancelada.                                           |
| `ConfigurationApiError` | `CONFIGURATION_ERROR`                | URL base, timeout o `fetch` inválidos.                                    |

Todas heredan de `ApiClientError` e incluyen `requestId`, `status`, `details`, `traceable` y `cause`.

```ts
import { HttpApiError } from '@cpgmae/api-client'

try {
  await client.get('/items', listEnvelope)
} catch (error) {
  if (error instanceof HttpApiError) {
    console.error(error.code, error.requestId)
  }
}
```

- `requestId` es `null` cuando la respuesta no lo incluye.
- `traceable` es verdadero solo cuando existe `requestId`.
- Los errores de API conservan el mensaje recibido.
- Los errores de cliente usan mensajes en español.

## Seguridad

- Las credenciales de sesión se envían con `credentials: 'same-origin'`.
- El cliente no almacena tokens ni credenciales.
- No se envían credenciales en el cuerpo.
- No se registran cuerpos ni datos personales.
- `accept` y `content-type` son cabeceras protegidas.
- Se permiten cabeceras adicionales, por ejemplo `x-csrf-token`.
- CSRF se implementa en T3.12.

## Límites

- No implementa autenticación, sesión, CSRF ni reglas de negocio.
- No valida cuerpos de solicitud; esa validación vive en `@cpgmae/contracts`.
- El documento OpenAPI lo publica la API en `/api/openapi.json`; este paquete consume los contratos compartidos.
- No incluye endpoints específicos; los módulos de dominio se agregan en sus tareas.
