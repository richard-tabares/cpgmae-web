import { authMeResponseSchema, type AuthMeData } from '@cpgmae/contracts/auth'
import { isUnauthorizedError } from '@/lib/api/errors'
import { createServerApi } from '@/lib/api/server'

export async function getAdminSession(): Promise<AuthMeData | null> {
  const api = await createServerApi({ tags: ['auth'], revalidate: 0, withCookies: true })
  try {
    const response = await api.get('/auth/me', authMeResponseSchema)
    return response?.data ?? null
  } catch (error) {
    if (isUnauthorizedError(error)) return null
    throw error
  }
}
