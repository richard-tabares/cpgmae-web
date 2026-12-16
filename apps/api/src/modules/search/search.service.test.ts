import { searchQuerySchema } from '@cpgmae/contracts/search'
import { describe, expect, it, vi } from 'vitest'
import { createSearchService } from './search.service.js'

const row = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  contentId: '223e4567-e89b-42d3-a456-426614174000',
  type: 'page',
  title: 'Transparencia',
  summary: 'Información pública',
  url: '/transparencia/transparencia',
  publishedAt: new Date('2026-01-10T12:00:00.000Z'),
  category: null,
  sectionCode: 'transparencia',
  highlight: '<mark>Transparencia</mark><script>alert(1)</script>',
}

const facets = {
  types: [{ value: 'page', total: 2 }],
  sections: [{ code: 'transparencia', total: 2 }],
  categories: [{ value: 'institucional', total: 1 }],
  years: [{ value: 2026, total: 2 }],
}

function query(input: Record<string, unknown> = { q: 'transparencia' }) {
  return searchQuerySchema.parse(input)
}

describe('createSearchService', () => {
  it('busca por texto, reanuda facetas y sanea el resaltado', async () => {
    const repository = {
      search: vi.fn().mockResolvedValue({ rows: [row], total: 1 }),
      facets: vi.fn().mockResolvedValue(facets),
    }
    const service = createSearchService({ repository: repository })

    const result = await service.search(query())

    expect(repository.search).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'fulltext', offset: 0, limit: 20 }),
    )
    expect(result.data.items[0]).toMatchObject({
      contentId: '223e4567-e89b-42d3-a456-426614174000',
      type: 'page',
      section: { code: 'transparencia', name: 'Transparencia' },
      highlight: '<mark>Transparencia</mark>',
      publishedAt: '2026-01-10T12:00:00.000Z',
    })
    expect(result.data.facets).toEqual({
      type: [{ value: 'page', count: 2 }],
      section: [{ code: 'transparencia', name: 'Transparencia', count: 2 }],
      category: [{ value: 'institucional', count: 1 }],
      year: [{ value: '2026', count: 2 }],
    })
    expect(result.meta).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 })
  })

  it('usa similitud cuando la búsqueda exacta no devuelve resultados', async () => {
    const repository = {
      search: vi
        .fn()
        .mockResolvedValueOnce({ rows: [], total: 0 })
        .mockResolvedValueOnce({ rows: [row], total: 1 }),
      facets: vi.fn().mockResolvedValue(facets),
    }
    const service = createSearchService({ repository: repository })

    const result = await service.search(query({ q: 'transparencia' }))

    expect(repository.search).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ mode: 'fulltext' }),
    )
    expect(repository.search).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ mode: 'similarity' }),
    )
    expect(result.data.items).toHaveLength(1)
  })

  it('busca solo por filtros cuando no hay texto', async () => {
    const repository = {
      search: vi.fn().mockResolvedValue({ rows: [row], total: 1 }),
      facets: vi.fn().mockResolvedValue(facets),
    }
    const service = createSearchService({ repository: repository })

    await service.search(query({ section: 'transparencia' }))

    expect(repository.search).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'filtered', limit: 20 }),
    )
  })

  it('devuelve facetas vacías cuando no hay resultados', async () => {
    const repository = {
      search: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
      facets: vi.fn(),
    }
    const service = createSearchService({ repository: repository })

    const result = await service.search(query({ q: 'inexistente' }))

    expect(result.data).toEqual({
      items: [],
      facets: { type: [], section: [], category: [], year: [] },
    })
    expect(result.meta.total).toBe(0)
    expect(repository.facets).not.toHaveBeenCalled()
  })

  it('ignora tipos de facetas desconocidos y usa el código como nombre de sección', async () => {
    const repository = {
      search: vi
        .fn()
        .mockResolvedValue({ rows: [{ ...row, sectionCode: 'otra-seccion' }], total: 1 }),
      facets: vi.fn().mockResolvedValue({
        types: [{ value: 'desconocido', total: 1 }],
        sections: [{ code: 'otra-seccion', total: 1 }],
        categories: [],
        years: [{ value: 2026, total: 1 }],
      }),
    }
    const service = createSearchService({ repository: repository })

    const result = await service.search(query({ q: 'transparencia' }))

    expect(result.data.items[0]?.section).toEqual({
      code: 'otra-seccion',
      name: 'otra-seccion',
    })
    expect(result.data.facets.type).toEqual([])
    expect(result.data.facets.section[0]?.name).toBe('otra-seccion')
    expect(result.data.facets.year[0]?.value).toBe('2026')
  })
})
