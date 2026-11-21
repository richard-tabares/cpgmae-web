import { errorResponseSchema } from '@cpgmae/contracts'
import { searchResponseSchema } from '@cpgmae/contracts/search'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import { createFakeDatabase } from '../../db/test/fake-database.js'
import type { SearchService } from './search.service.js'

function app(search: SearchService) {
  const container = createContainer(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_VERSION: 'test',
      DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    }),
    { database: createFakeDatabase(), searchService: search },
  )
  return createApp(container)
}

const emptyResult = {
  data: {
    items: [],
    facets: { type: [], section: [], category: [], year: [] },
  },
  meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
}

describe('GET /api/v1/search', () => {
  it('devuelve resultados y facetas con el contrato compartido', async () => {
    const search = vi.fn().mockResolvedValue(emptyResult)
    const response = await request(app({ search })).get('/api/v1/search?q=transparencia')

    expect(response.status).toBe(200)
    expect(searchResponseSchema.parse(response.body)).toEqual(emptyResult)
    expect(search).toHaveBeenCalledWith(expect.objectContaining({ q: 'transparencia' }))
  })

  it('rechaza texto corto sin filtros y páginas mayores a 100', async () => {
    const search = vi.fn()
    const server = app({ search })

    const short = await request(server).get('/api/v1/search?q=a')
    expect(short.status).toBe(400)
    expect(errorResponseSchema.parse(short.body).error.code).toBe('VALIDATION_ERROR')

    const oversized = await request(server).get('/api/v1/search?q=plan&pageSize=101')
    expect(oversized.status).toBe(400)
    expect(errorResponseSchema.parse(oversized.body).error.code).toBe('VALIDATION_ERROR')
    expect(search).not.toHaveBeenCalled()
  })
})
