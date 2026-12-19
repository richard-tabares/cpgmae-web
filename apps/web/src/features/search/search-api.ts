import type { QueryParams } from '@cpgmae/api-client'
import { searchResponseSchema, type SearchResponse } from '@cpgmae/contracts/search'
import { createBrowserApi } from '@/lib/api/client'

export async function searchPortal(
  query: QueryParams,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const api = createBrowserApi()
  const response = await api.get('/search', searchResponseSchema, { query, signal })
  if (response === null) throw new Error('La búsqueda no devolvió datos.')
  return response
}
