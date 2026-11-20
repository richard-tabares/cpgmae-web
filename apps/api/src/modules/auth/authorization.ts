export const MFA_REQUIRED_ROLES = new Set(['admin'])

const MAX_SESSION_AGE_MS = 7 * 24 * 60 * 60 * 1000

export function hasPermission(
  permissions: readonly string[],
  required: readonly string[],
): boolean {
  if (permissions.includes('system:all')) return true
  return required.every((permission) => permissions.includes(permission))
}

export function isMfaRequired(roles: readonly string[], twoFactorEnabled: boolean): boolean {
  return !twoFactorEnabled && roles.some((role) => MFA_REQUIRED_ROLES.has(role))
}

export function isSessionExpired(createdAt: Date, now: Date): boolean {
  return now.getTime() - createdAt.getTime() > MAX_SESSION_AGE_MS
}
