import { createItemEnvelopeSchema } from '@cpgmae/contracts/common'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createApiClient } from './client.js'
import { ConfigurationApiError } from './errors.js'

const envelope = createItemEnvelopeSchema(z.object({ ok: z.boolean() }))

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createApiClient', () => {
  it('falla en servidor sin URL base', () => {
    expect(() => createApiClient()).toThrow(ConfigurationApiError)
  })

  it('falla con un tiempo límite inválido', () => {
    expect(() =>
      createApiClient({ baseUrl: 'http://localhost:3001/api/v1', timeoutMs: 0 }),
    ).toThrow(ConfigurationApiError)
  })

  it('falla si el runtime no dispone de fetch', () => {
    vi.stubGlobal('fetch', undefined)
    expect(() => createApiClient({ baseUrl: 'http://localhost:3001/api/v1' })).toThrow(
      ConfigurationApiError,
    )
  })

  it('usa /api/v1 en navegador', async () => {
    vi.stubGlobal('window', {})
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({ fetch: fetchMock })

    const result = await client.get('/health', envelope)

    expect(result).toEqual({ data: { ok: true }, meta: {} })
    const [url] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/v1/health')
  })

  it('usa la URL base configurada', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    await client.get('/health', envelope)

    const [url] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('http://localhost:3001/api/v1/health')
  })

  it('ejecuta POST con cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    await client.post('/items', { ok: true }, envelope)

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(JSON.stringify({ ok: true }))
  })

  it('ejecuta POST con FormData sin content-type manual', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })
    const formData = new FormData()
    formData.set('name', 'Prueba')

    await client.postForm('/items', formData, envelope)

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(formData)
    expect(new Headers(init?.headers).get('content-type')).toBeNull()
  })

  it('ejecuta PUT con cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    await client.put('/items/1', { ok: true }, envelope)

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('PUT')
    expect(init?.body).toBe(JSON.stringify({ ok: true }))
  })

  it('ejecuta PATCH con cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    await client.patch('/items/1', { ok: true }, envelope)

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('PATCH')
    expect(init?.body).toBe(JSON.stringify({ ok: true }))
  })

  it('ejecuta DELETE sin cuerpo', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    const result = await client.delete('/items/1', envelope)

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(result).toBeNull()
    expect(init?.method).toBe('DELETE')
    expect(init?.body).toBeUndefined()
  })

  it('expone request con método explícito', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValue(jsonResponse({ data: { ok: true }, meta: {} }))
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetch: fetchMock,
    })

    const result = await client.request({ method: 'GET', path: '/health', schema: envelope })

    expect(result).toEqual({ data: { ok: true }, meta: {} })
  })
})
