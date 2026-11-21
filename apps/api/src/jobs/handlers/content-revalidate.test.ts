import pino from 'pino'
import type { Job } from 'pg-boss'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadEnv } from '../../config/env.js'
import { createContentRevalidateHandler } from './content-revalidate.js'

function createEnv(overrides: NodeJS.ProcessEnv = {}) {
  return loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    ...overrides,
  })
}

function jobs(): Job<unknown>[] {
  return [{ data: { paths: ['/noticias/ejemplo'] } }] as unknown as Job<unknown>[]
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('handler de revalidación', () => {
  it('omite la llamada si no hay URL configurada', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const handler = createContentRevalidateHandler({
      env: createEnv(),
      logger: pino({ level: 'silent' }),
    })

    await handler(jobs())
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('llama al BFF con el secreto configurado', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(null, { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    const handler = createContentRevalidateHandler({
      env: createEnv({
        REVALIDATE_URL: 'https://example.test/bff/revalidate',
        REVALIDATE_SECRET: 'secreto-de-revalidacion',
      }),
      logger: pino({ level: 'silent' }),
    })

    await handler(jobs())

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://example.test/bff/revalidate')
    expect(init?.method).toBe('POST')
    const headers = init?.headers as Record<string, string> | undefined
    expect(headers?.['x-revalidate-secret']).toBe('secreto-de-revalidacion')
  })

  it('falla para que la cola reintente cuando el BFF responde error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => Promise.resolve(new Response(null, { status: 500 }))),
    )

    const handler = createContentRevalidateHandler({
      env: createEnv({
        REVALIDATE_URL: 'https://example.test/bff/revalidate',
        REVALIDATE_SECRET: 'secreto-de-revalidacion',
      }),
      logger: pino({ level: 'silent' }),
    })

    await expect(handler(jobs())).rejects.toThrow('500')
  })
})
