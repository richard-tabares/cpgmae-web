import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SearchResponse } from '@cpgmae/contracts/search'
import { searchPortal } from './search-api'

const mocks = vi.hoisted(() => ({
  createBrowserApi: vi.fn(),
  get: vi.fn(),
}))

vi.mock('@/lib/api/client', () => ({
  createBrowserApi: mocks.createBrowserApi,
}))

const response: SearchResponse = {
  data: {
    items: [],
    facets: { type: [], section: [], category: [], year: [] },
  },
  meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
}

describe('searchPortal', () => {
  beforeEach(() => {
    mocks.createBrowserApi.mockReset()
    mocks.get.mockReset()
    mocks.createBrowserApi.mockReturnValue({ get: mocks.get })
  })

  it('consulta el endpoint de búsqueda con el contrato compartido y la señal', async () => {
    mocks.get.mockResolvedValue(response)
    const controller = new AbortController()

    const result = await searchPortal({ q: 'informe', page: 1 }, controller.signal)

    expect(result).toBe(response)
    expect(mocks.get).toHaveBeenCalledWith(
      '/search',
      expect.anything(),
      { query: { q: 'informe', page: 1 }, signal: controller.signal },
    )
  })

  it('falla si el servicio no devuelve datos', async () => {
    mocks.get.mockResolvedValue(null)

    await expect(searchPortal({ q: 'informe' })).rejects.toThrow(
      'La búsqueda no devolvió datos.',
    )
  })
})
