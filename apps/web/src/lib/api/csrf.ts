import { csrfTokenResponseSchema } from '@cpgmae/contracts/security'
import { createBrowserApi } from './client'

export async function getCsrfToken(): Promise<string> {
  const api = createBrowserApi()
  const response = await api.get('/security/csrf', csrfTokenResponseSchema)
  if (response === null) {
    throw new Error('No se pudo obtener el token de seguridad.')
  }
  return response.data.token
}

export function csrfHeaders(token: string): Record<string, string> {
  return { 'x-csrf-token': token }
}
