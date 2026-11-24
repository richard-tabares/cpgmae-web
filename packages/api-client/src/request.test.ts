import { createItemEnvelopeSchema, createListEnvelopeSchema } from '@cpgmae/contracts/common'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import {
  AbortApiError,
  ContractApiError,
  HttpApiError,
  NetworkApiError,
  TimeoutApiError,
} from './errors.js'
import { request } from './request.js'
import type { ResolvedClientConfig } from './request.js'

const itemSchema = z.object({ id: z.uuid(), name: z.string() })
const itemEnvelope = createItemEnvelopeSchema(itemSchema)
const itemId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

function createConfig(
  fetchMock: typeof fetch,
  overrides: Partial<ResolvedClientConfig> = {},
): ResolvedClientConfig {
  return {
    baseUrl: 'http://localhost:3001/api/v1',
    timeoutMs: 1000,
    fetch: fetchMock,
    defaultHeaders: {},
    ...overrides,
  }
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Se esperaba un error')
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('request exitoso', () => {
  it('devuelve datos validados en una respuesta con cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: itemId, name: 'Item' }, meta: {} }))

    const result = await request(createConfig(fetchMock), {
      method: 'GET',
      path: '/items/1',
      schema: itemEnvelope,
    })

    expect(result).toEqual({ data: { id: itemId, name: 'Item' }, meta: {} })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('http://localhost:3001/api/v1/items/1')
    expect(init?.method).toBe('GET')
    expect(init?.credentials).toBe('same-origin')
    const headers = new Headers(init?.headers)
    expect(headers.get('accept')).toBe('application/json')
    expect(headers.get('content-type')).toBeNull()
  })

  it('valida un listado con metadatos', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    const listEnvelope = createListEnvelopeSchema(itemSchema)
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: [],
        meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      }),
    )

    const result = await request(createConfig(fetchMock), {
      method: 'GET',
      path: '/items',
      schema: listEnvelope,
    })

    expect(result).toEqual({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    })
  })

  it('devuelve null ante 204', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    const result = await request(createConfig(fetchMock), {
      method: 'DELETE',
      path: '/items/1',
      schema: itemEnvelope,
    })

    expect(result).toBeNull()
  })

  it('serializa query y protege las cabeceras obligatorias', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: itemId, name: 'Item' }, meta: {} }))

    await request(createConfig(fetchMock, { defaultHeaders: { 'x-client': 'web' } }), {
      method: 'POST',
      path: 'items',
      schema: itemEnvelope,
      query: { page: 2, pageSize: 50, cursor: null, empty: undefined },
      json: { name: 'Item' },
      headers: {
        accept: 'text/html',
        'content-type': 'text/plain',
        'x-csrf-token': 'token',
        'x-client': 'override',
      },
    })

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('http://localhost:3001/api/v1/items?page=2&pageSize=50')
    const headers = new Headers(init?.headers)
    expect(headers.get('accept')).toBe('application/json')
    expect(headers.get('content-type')).toBe('application/json')
    expect(headers.get('x-csrf-token')).toBe('token')
    expect(headers.get('x-client')).toBe('override')
    expect(init?.body).toBe(JSON.stringify({ name: 'Item' }))
  })
})

describe('invocación de fetch', () => {
  it('no invoca fetch como método del objeto de configuración', async () => {
    let receiverWasValid = false
    const strictFetch = function (this: unknown): Promise<Response> {
      receiverWasValid = this === undefined || this === globalThis
      if (!receiverWasValid) {
        throw new TypeError('Illegal invocation')
      }
      return Promise.resolve(jsonResponse({ data: { id: itemId, name: 'Item' }, meta: {} }))
    } as unknown as typeof fetch

    const result = await request(createConfig(strictFetch), {
      method: 'GET',
      path: '/items/1',
      schema: itemEnvelope,
    })

    expect(result).toEqual({ data: { id: itemId, name: 'Item' }, meta: {} })
    expect(receiverWasValid).toBe(true)
  })
})

describe('errores de respuesta', () => {
  it('convierte un error uniforme en HttpApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'No encontrado',
            requestId: 'req-1',
          },
        },
        404,
      ),
    )

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items/1',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(HttpApiError)
    expect(error).toMatchObject({
      code: 'NOT_FOUND',
      message: 'No encontrado',
      status: 404,
      requestId: 'req-1',
      traceable: true,
    })
  })

  it('tolera un requestId ausente y lo representa como null', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'CONFLICT',
            message: 'Conflicto',
          },
        },
        409,
      ),
    )

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'POST',
        path: '/items',
        json: {},
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(HttpApiError)
    expect(error).toMatchObject({ requestId: null, traceable: false })
  })

  it('usa x-request-id cuando el cuerpo no lo incluye', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'CONFLICT',
            message: 'Conflicto',
          },
        },
        409,
        { 'x-request-id': 'req-header' },
      ),
    )

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'POST',
        path: '/items',
        json: {},
        schema: itemEnvelope,
      }),
    )

    expect(error).toMatchObject({ requestId: 'req-header', traceable: true })
  })

  it('convierte un error malformado en ContractApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'sin formato' }, 500, { 'x-request-id': 'req-header' }),
    )

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
    expect(error).toMatchObject({
      code: 'CONTRACT_ERROR',
      status: 500,
      requestId: 'req-header',
      traceable: true,
    })
  })

  it('convierte un código desconocido en ContractApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'TEAPOT',
            message: 'No existe',
            requestId: 'req-2',
          },
        },
        400,
      ),
    )

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
    expect(error).toMatchObject({ requestId: 'req-2', status: 400 })
  })

  it('convierte un error sin cuerpo en ContractApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }))

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
    expect(error).toMatchObject({ status: 500, requestId: null })
  })
})

describe('errores de contrato exitoso', () => {
  it('rechaza un JSON inválido', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(new Response('no-json', { status: 200 }))

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
    expect(error).toMatchObject({ status: 200 })
  })

  it('rechaza un cuerpo que no cumple el esquema', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: 'no-uuid', name: 'Item' }, meta: {} }))

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
    expect(error).toMatchObject({ code: 'CONTRACT_ERROR' })
  })

  it('rechaza una respuesta exitosa sin cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(new Response('', { status: 200 }))

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(ContractApiError)
  })
})

describe('errores de transporte', () => {
  it('convierte un fallo de red en NetworkApiError sin reintentar', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
      }),
    )

    expect(error).toBeInstanceOf(NetworkApiError)
    expect(error).toMatchObject({ code: 'NETWORK_ERROR', requestId: null })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('convierte el tiempo límite en TimeoutApiError', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'))
          })
        }),
    )

    const promise = request(createConfig(fetchMock, { timeoutMs: 100 }), {
      method: 'GET',
      path: '/items',
      schema: itemEnvelope,
    })
    const captured = captureError(promise)
    await vi.advanceTimersByTimeAsync(100)
    const error = await captured

    expect(error).toBeInstanceOf(TimeoutApiError)
    expect(error).toMatchObject({ code: 'TIMEOUT' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('respeta la cancelación externa', async () => {
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'))
          })
        }),
    )
    const controller = new AbortController()

    const promise = request(createConfig(fetchMock), {
      method: 'GET',
      path: '/items',
      schema: itemEnvelope,
      signal: controller.signal,
    })
    const captured = captureError(promise)
    controller.abort()
    const error = await captured

    expect(error).toBeInstanceOf(AbortApiError)
    expect(error).toMatchObject({ code: 'ABORTED' })
  })

  it('no envía la solicitud si la señal ya está cancelada', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    const controller = new AbortController()
    controller.abort()

    const error = await captureError(
      request(createConfig(fetchMock), {
        method: 'GET',
        path: '/items',
        schema: itemEnvelope,
        signal: controller.signal,
      }),
    )

    expect(error).toBeInstanceOf(AbortApiError)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
