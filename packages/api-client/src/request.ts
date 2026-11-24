import { errorCodeSchema } from '@cpgmae/contracts/common'
import { z } from 'zod'
import {
  AbortApiError,
  ApiClientError,
  ContractApiError,
  HttpApiError,
  NetworkApiError,
  TimeoutApiError,
  isAbortError,
} from './errors.js'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue>

export type RequestOptions<T> = {
  method: HttpMethod
  path: string
  schema: z.ZodType<T>
  query?: QueryParams
  json?: unknown
  formData?: FormData
  headers?: Record<string, string>
  signal?: AbortSignal
}

export type ResolvedClientConfig = {
  baseUrl: string
  timeoutMs: number
  fetch: typeof fetch
  defaultHeaders: Record<string, string>
}

const receivedErrorSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string().min(1),
    details: z.unknown().optional(),
    requestId: z.string().min(1).nullable().optional(),
  }),
})

export function buildUrl(baseUrl: string, path: string, query?: QueryParams): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${baseUrl}${normalizedPath}`
  if (query === undefined) {
    return url
  }

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue
    }
    search.set(key, String(value))
  }

  const queryString = search.toString()
  return queryString.length === 0 ? url : `${url}?${queryString}`
}

export function buildHeaders(
  defaultHeaders: Record<string, string>,
  requestHeaders: Record<string, string> | undefined,
  hasJson: boolean,
): Headers {
  const headers = new Headers(defaultHeaders)
  if (requestHeaders !== undefined) {
    for (const [key, value] of Object.entries(requestHeaders)) {
      headers.set(key, value)
    }
  }
  headers.set('accept', 'application/json')
  if (hasJson) {
    headers.set('content-type', 'application/json')
  }
  return headers
}

function getRequestIdFromHeader(headers: Headers): string | null {
  const requestId = headers.get('x-request-id')
  return requestId !== null && requestId.length > 0 ? requestId : null
}

function extractRequestId(body: unknown, headers: Headers): string | null {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const error = body.error
    if (typeof error === 'object' && error !== null && 'requestId' in error) {
      const requestId = error.requestId
      if (typeof requestId === 'string' && requestId.length > 0) {
        return requestId
      }
    }
  }
  return getRequestIdFromHeader(headers)
}

function parseJsonBody(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ContractApiError('La respuesta del servicio no es JSON válido.')
  }
}

async function parseSuccess<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  const requestId = getRequestIdFromHeader(response.headers)
  const text = await response.text()
  if (text.length === 0) {
    throw new ContractApiError('La respuesta exitosa no tiene cuerpo.', {
      status: response.status,
      requestId,
    })
  }

  let body: unknown
  try {
    body = parseJsonBody(text)
  } catch (error) {
    if (error instanceof ContractApiError) {
      throw new ContractApiError(error.message, { status: response.status, requestId })
    }
    throw error
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new ContractApiError('La respuesta del servicio no cumple el contrato.', {
      status: response.status,
      requestId,
      details: parsed.error.issues,
    })
  }

  return parsed.data
}

async function parseError(response: Response): Promise<ApiClientError> {
  const requestIdFromHeader = getRequestIdFromHeader(response.headers)
  const text = await response.text()

  if (text.length === 0) {
    return new ContractApiError('El servicio respondió con un error sin cuerpo.', {
      status: response.status,
      requestId: requestIdFromHeader,
    })
  }

  let body: unknown
  try {
    body = JSON.parse(text) as unknown
  } catch {
    return new ContractApiError('El error del servicio no es JSON válido.', {
      status: response.status,
      requestId: requestIdFromHeader,
    })
  }

  const parsed = receivedErrorSchema.safeParse(body)
  if (parsed.success) {
    const { code, message, details, requestId } = parsed.data.error
    return new HttpApiError(code, message, {
      details,
      requestId: requestId ?? requestIdFromHeader,
      status: response.status,
    })
  }

  return new ContractApiError('El error del servicio no cumple el contrato.', {
    status: response.status,
    requestId: extractRequestId(body, response.headers),
    details: parsed.error.issues,
  })
}

export async function request<T>(
  config: ResolvedClientConfig,
  options: RequestOptions<T>,
): Promise<T | null> {
  const { method, path, schema, query, json, formData, headers: requestHeaders, signal } = options

  if (signal?.aborted === true) {
    throw new AbortApiError()
  }

  const url = buildUrl(config.baseUrl, path, query)
  const hasJson = json !== undefined
  const hasForm = formData !== undefined
  const headers = buildHeaders(config.defaultHeaders, requestHeaders, hasJson)
  const body = hasForm ? formData : hasJson ? JSON.stringify(json) : undefined
  const controller = new AbortController()
  let timedOut = false
  let externallyAborted = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, config.timeoutMs)

  const onAbort = (): void => {
    externallyAborted = true
    controller.abort()
  }

  signal?.addEventListener('abort', onAbort, { once: true })

  try {
    const { fetch: fetchImpl } = config
    const response = await fetchImpl(url, {
      method,
      headers,
      body,
      credentials: 'same-origin',
      signal: controller.signal,
    })

    if (response.status === 204) {
      return null
    }

    if (!response.ok) {
      throw await parseError(response)
    }

    return await parseSuccess(response, schema)
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error
    }
    if (timedOut) {
      throw new TimeoutApiError(undefined, { cause: error })
    }
    if (externallyAborted) {
      throw new AbortApiError(undefined, { cause: error })
    }
    if (isAbortError(error)) {
      throw new AbortApiError(undefined, { cause: error })
    }
    throw new NetworkApiError(undefined, { cause: error })
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener('abort', onAbort)
  }
}
