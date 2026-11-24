import { authMeResponseSchema, type AuthMeData } from '@cpgmae/contracts/auth'
import { createBrowserApi } from '@/lib/api/client'
import { isUnauthorizedError } from '@/lib/api/errors'

const AUTH_BASE_URL = '/api/auth'

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no son correctos.',
  INVALID_EMAIL: 'El correo no tiene un formato válido.',
  INVALID_PASSWORD: 'La contraseña no es válida.',
  PASSWORD_TOO_SHORT: 'La contraseña debe tener al menos 12 caracteres.',
  PASSWORD_TOO_LONG: 'La contraseña no puede superar los 128 caracteres.',
  INVALID_CODE: 'El código de verificación no es válido o expiró.',
  INVALID_TWO_FACTOR_COOKIE: 'La verificación expiró. Inicia sesión de nuevo.',
  TWO_FACTOR_NOT_ENABLED: 'El segundo factor no está activo en esta cuenta.',
  INVALID_BACKUP_CODE: 'El código de respaldo no es válido.',
  USER_NOT_FOUND: 'No se encontró la cuenta.',
  SESSION_EXPIRED: 'La sesión expiró. Inicia sesión de nuevo.',
}

export class AuthClientError extends Error {
  readonly code: string | null
  readonly status: number

  constructor(message: string, code: string | null, status: number) {
    super(message)
    this.name = 'AuthClientError'
    this.code = code
    this.status = status
  }
}

type ErrorBody = {
  message?: unknown
  code?: unknown
  error?: unknown
}

function messageFromBody(body: unknown, status: number): AuthClientError {
  if (typeof body === 'object' && body !== null) {
    const value = body as ErrorBody
    const code = typeof value.code === 'string' ? value.code : null
    const direct = typeof value.message === 'string' ? value.message : null
    const nested =
      typeof value.error === 'object' &&
      value.error !== null &&
      typeof (value.error as ErrorBody).message === 'string'
        ? ((value.error as ErrorBody).message as string)
        : null
    const fallback = code !== null && MESSAGES[code] !== undefined ? MESSAGES[code] : null
    return new AuthClientError(
      fallback ?? direct ?? nested ?? 'No fue posible completar la operación.',
      code,
      status,
    )
  }
  return new AuthClientError('No fue posible completar la operación.', null, status)
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${AUTH_BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body ?? {}),
  })

  const text = await response.text()
  let parsed: unknown = null
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = null
    }
  }

  if (!response.ok) {
    throw messageFromBody(parsed, response.status)
  }

  return (parsed ?? {}) as T
}

export type SignInResult = { twoFactorRedirect: boolean }

export async function signInWithEmail(email: string, password: string): Promise<SignInResult> {
  const result = await request<{ twoFactorRedirect?: boolean }>('/sign-in/email', {
    email,
    password,
  })
  return { twoFactorRedirect: result.twoFactorRedirect === true }
}

export async function signOut(): Promise<void> {
  await request('/sign-out', {})
}

export async function verifyTotp(code: string): Promise<void> {
  await request('/two-factor/verify-totp', { code })
}

export type TwoFactorEnrollment = { totpURI: string; backupCodes: string[] }

export async function enableTwoFactor(password: string): Promise<TwoFactorEnrollment> {
  const result = await request<{ totpURI?: string; backupCodes?: string[] }>('/two-factor/enable', {
    password,
  })
  return {
    totpURI: result.totpURI ?? '',
    backupCodes: Array.isArray(result.backupCodes) ? result.backupCodes : [],
  }
}

export async function generateBackupCodes(password: string): Promise<string[]> {
  const result = await request<{ backupCodes?: string[] }>('/two-factor/generate-backup-codes', {
    password,
  })
  return Array.isArray(result.backupCodes) ? result.backupCodes : []
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await request('/change-password', {
    currentPassword,
    newPassword,
    revokeOtherSessions: false,
  })
}

export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  await request('/request-password-reset', { email, redirectTo })
}

export async function resetPassword(newPassword: string, token: string): Promise<void> {
  await request('/reset-password', { newPassword, token })
}

export async function fetchAdminSession(): Promise<AuthMeData | null> {
  const api = createBrowserApi()
  try {
    const response = await api.get('/auth/me', authMeResponseSchema)
    return response?.data ?? null
  } catch (error) {
    if (isUnauthorizedError(error)) return null
    throw error
  }
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof AuthClientError) return error.message
  return 'No fue posible conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.'
}
