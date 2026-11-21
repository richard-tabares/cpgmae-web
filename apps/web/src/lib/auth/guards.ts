import { redirect } from 'next/navigation'
import type { AuthMeData } from '@cpgmae/contracts/auth'
import { getAdminSession } from './session'

export async function requireAdminSession(): Promise<AuthMeData> {
  const session = await getAdminSession()
  if (session === null || session.mfaRequired || session.mustChangePassword) {
    redirect('/')
  }
  return session
}
