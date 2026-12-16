import { describe, expect, it } from 'vitest'
import { searchQuerySchema, searchResponseSchema } from './index.js'

describe('searchQuerySchema', () => {
  it('aplica paginación y acepta texto', () => {
    expect(searchQuerySchema.parse({ q: '  transparencia  ' })).toMatchObject({
      q: 'transparencia',
      page: 1,
      pageSize: 20,
    })
  })

  it('acepta tipos separados por coma y repetidos', () => {
    expect(searchQuerySchema.parse({ type: 'page,news' }).type).toEqual(['page', 'news'])
    expect(searchQuerySchema.parse({ type: ['page', 'document'] }).type).toEqual([
      'page',
      'document',
    ])
  })

  it('permite omitir q cuando hay filtros', () => {
    expect(searchQuerySchema.parse({ section: 'planeacion' })).toMatchObject({
      section: 'planeacion',
      page: 1,
    })
  })

  it('rechaza texto de un carácter sin filtros', () => {
    expect(searchQuerySchema.safeParse({ q: 'a' }).success).toBe(false)
  })

  it('acepta texto de un carácter con filtros', () => {
    expect(searchQuerySchema.safeParse({ q: 'a', year: 2026 }).success).toBe(true)
  })

  it('rechaza una consulta sin texto ni filtros', () => {
    expect(searchQuerySchema.safeParse({}).success).toBe(false)
    expect(searchQuerySchema.safeParse({ q: '   ' }).success).toBe(false)
  })

  it('rechaza pageSize mayor a 100', () => {
    expect(searchQuerySchema.safeParse({ q: 'plan', pageSize: 101 }).success).toBe(false)
  })

  it('rechaza un rango de fechas invertido o inválido', () => {
    expect(searchQuerySchema.safeParse({ from: '2026-12-31', to: '2026-01-01' }).success).toBe(
      false,
    )
    expect(searchQuerySchema.safeParse({ q: 'plan', from: '2026-13-01' }).success).toBe(false)
  })

  it('rechaza tipos desconocidos', () => {
    expect(searchQuerySchema.safeParse({ q: 'plan', type: 'page,pqrsd' }).success).toBe(false)
  })
})

describe('searchResponseSchema', () => {
  it('valida resultados, facetas y metadatos', () => {
    const parsed = searchResponseSchema.parse({
      data: {
        items: [
          {
            id: '123e4567-e89b-42d3-a456-426614174000',
            contentId: '223e4567-e89b-42d3-a456-426614174000',
            type: 'page',
            title: 'Transparencia',
            summary: 'Información pública',
            url: '/transparencia/transparencia',
            publishedAt: '2026-01-01T00:00:00.000Z',
            category: null,
            section: { code: 'transparencia', name: 'Transparencia' },
            highlight: 'Información <mark>pública</mark>',
          },
        ],
        facets: {
          type: [{ value: 'page', count: 1 }],
          section: [{ code: 'transparencia', name: 'Transparencia', count: 1 }],
          category: [],
          year: [{ value: '2026', count: 1 }],
        },
      },
      meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    })

    expect(parsed.data.items[0]?.type).toBe('page')
  })
})
