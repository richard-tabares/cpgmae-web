import { createApiClient, type ApiClient } from '@cpgmae/api-client'

export function createBrowserApi(): ApiClient {
  return createApiClient({ baseUrl: '/api/v1' })
}
