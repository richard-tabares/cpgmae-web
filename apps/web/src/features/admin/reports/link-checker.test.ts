import { describe, expect, it, vi } from 'vitest'
import { checkLinks } from './link-checker'

const BASE_URL = 'https://portal.test'

function response(body: string, status = 200): Response {
  return new Response(body, { status })
}

function requestUrl(input: string | URL | Request): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.toString()
  return input.url
}

describe('checkLinks', () => {
  it('detecta páginas y enlaces internos rotos', async () => {
    const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) => {
      const url = requestUrl(input)
      if (url === `${BASE_URL}/sitemap.xml`) {
        return Promise.resolve(
          response(
            '<urlset><url><loc>https://portal.test/ok</loc></url><url><loc>https://portal.test/broken</loc></url></urlset>',
          ),
        )
      }
      if (url === `${BASE_URL}/ok`) {
        return Promise.resolve(
          response(
            '<a href="/missing">Falta</a><a href="/api/privado">API</a><a href="#inicio">Inicio</a><a href="mailto:x@test.co">Correo</a><a href="https://externo.test">Externo</a>',
          ),
        )
      }
      if (url === `${BASE_URL}/broken`) return Promise.resolve(response('', 500))
      if (init?.method === 'HEAD' && url === `${BASE_URL}/missing`) {
        return Promise.resolve(response('', 404))
      }
      return Promise.resolve(response(''))
    })

    const result = await checkLinks({ baseUrl: BASE_URL, fetchImpl, concurrency: 2 })

    expect(result.pagesScanned).toBe(2)
    expect(result.linksChecked).toBe(1)
    expect(result.brokenLinks).toEqual([
      { from: `${BASE_URL}/ok`, to: `${BASE_URL}/missing`, status: 404 },
      { from: 'sitemap.xml', to: `${BASE_URL}/broken`, status: 500 },
    ])
  })

  it('marca como roto un enlace sin respuesta y reintenta HEAD con GET', async () => {
    const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) => {
      const url = requestUrl(input)
      if (url === `${BASE_URL}/sitemap.xml`) {
        return Promise.resolve(
          response('<urlset><url><loc>https://portal.test/inicio</loc></url></urlset>'),
        )
      }
      if (url === `${BASE_URL}/inicio`) {
        return Promise.resolve(
          response('<a href="/sin-red">Sin red</a><a href="/sin-head">Sin HEAD</a>'),
        )
      }
      if (url === `${BASE_URL}/sin-red`) return Promise.reject(new Error('network down'))
      if (url === `${BASE_URL}/sin-head` && init?.method === 'HEAD') {
        return Promise.resolve(response('', 405))
      }
      if (url === `${BASE_URL}/sin-head`) return Promise.resolve(response(''))
      return Promise.resolve(response(''))
    })

    const result = await checkLinks({ baseUrl: BASE_URL, fetchImpl })

    expect(result.brokenLinks).toEqual([
      { from: `${BASE_URL}/inicio`, to: `${BASE_URL}/sin-red`, status: 0 },
    ])
  })

  it('falla si el sitemap no está disponible', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(response('', 503)))

    await expect(checkLinks({ baseUrl: BASE_URL, fetchImpl })).rejects.toThrow('sitemap')
  })
})
