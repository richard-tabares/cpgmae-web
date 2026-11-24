import { redirect } from 'next/navigation'
import type { AuthMeData } from '@cpgmae/contracts/auth'
import { AUTH_ROUTES } from './redirects'
import { getAdminSession } from './session'

export async function requireSession(): Promise<AuthMeData> {
  const session = await getAdminSession()
  if (session === null) {
    redirect(AUTH_ROUTES.signIn)
  }
  return session
}

export async function requireAdminSession(): Promise<AuthMeData> {
  const session = await requireSession()
  if (session.mfaRequired) {
    redirect(AUTH_ROUTES.mfa)
  }
  if (session.mustChangePassword) {
    redirect(AUTH_ROUTES.changePassword)
  }
  return session
}
