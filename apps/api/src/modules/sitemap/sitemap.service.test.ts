import { describe, expect, it, vi } from 'vitest'
import { createSitemapService } from './sitemap.service.js'

describe('servicio de sitemap', () => {
  it('agrupa URLs, elimina fragmentos y conserva la fecha más reciente', async () => {
    const repository = {
      listPublished: vi.fn(() =>
        Promise.resolve([
          { loc: '/noticias', updatedAt: new Date('2026-01-01T00:00:00.000Z') },
          { loc: '/noticias', updatedAt: new Date('2026-02-01T00:00:00.000Z') },
          { loc: '/preguntas-frecuentes#1', updatedAt: new Date('2026-01-01T00:00:00.000Z') },
          { loc: 'https://externo.test', updatedAt: new Date('2026-01-01T00:00:00.000Z') },
        ]),
      ),
    }
    const service = createSitemapService({ repository })

    await expect(service.list()).resolves.toEqual([
      { loc: '/noticias', lastmod: '2026-02-01T00:00:00.000Z' },
    ])
  })
})
