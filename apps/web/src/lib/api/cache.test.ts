import { describe, expect, it, vi } from 'vitest'
import { createCachingFetch } from './cache'

describe('createCachingFetch', () => {
  it('desactiva la caché de datos con no-store', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    const cachingFetch = createCachingFetch({ tags: ['content', 'transparency'], revalidate: 300 })
    await cachingFetch('https://example.test/api/v1/transparency', { method: 'GET' })

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://example.test/api/v1/transparency')
    expect(init).toMatchObject({ method: 'GET', cache: 'no-store' })
    expect(init).not.toHaveProperty('next')

    vi.unstubAllGlobals()
  })
})
