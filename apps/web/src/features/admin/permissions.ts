import type { AuthMeData } from '@cpgmae/contracts/auth'

export function hasPermission(session: AuthMeData, permission: string): boolean {
  return session.permissions.includes('system:all') || session.permissions.includes(permission)
}

export function hasAnyPermission(session: AuthMeData, permissions: string[]): boolean {
  return permissions.some((permission) => hasPermission(session, permission))
}

export function canWrite(session: AuthMeData, resource: string): boolean {
  return hasPermission(session, `${resource}:write`)
}
