import { HttpApiError } from '@cpgmae/api-client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AuthClientError,
  changePassword,
  enableTwoFactor,
  fetchAdminSession,
  generateBackupCodes,
  getAuthErrorMessage,
  requestPasswordReset,
  resetPassword,
  signInWithEmail,
  signOut,
  verifyTotp,
} from './client'

const mocks = vi.hoisted(() => ({ get: vi.fn(), createBrowserApi: vi.fn() }))

vi.mock('@/lib/api/client', () => ({
  createBrowserApi: mocks.createBrowserApi,
}))

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('cliente de autenticación', () => {
  it('inicia sesión y detecta el segundo factor', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ twoFactorRedirect: true }))

    await expect(signInWithEmail('a@b.co', 'password-1234')).resolves.toEqual({
      twoFactorRedirect: true,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/sign-in/email',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('traduce errores de credenciales', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Bad' }, 401),
    )

    await expect(signInWithEmail('a@b.co', 'password-1234')).rejects.toThrow(
      'El correo o la contraseña no son correctos.',
    )
  })

  it('usa el mensaje directo si no hay traducción', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ message: 'Mensaje del servidor' }, 400),
    )

    await expect(signOut()).rejects.toThrow('Mensaje del servidor')
  })

  it('tolera respuestas sin cuerpo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))
    await expect(signOut()).resolves.toBeUndefined()
  })

  it('devuelve el URI y los códigos de respaldo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ totpURI: 'otpauth://totp/x?secret=ABC', backupCodes: ['a', 'b'] }),
    )
    await expect(enableTwoFactor('password-1234')).resolves.toEqual({
      totpURI: 'otpauth://totp/x?secret=ABC',
      backupCodes: ['a', 'b'],
    })
  })

  it('normaliza códigos de respaldo ausentes', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(jsonResponse({})))
    await expect(generateBackupCodes('password-1234')).resolves.toEqual([])
    await expect(enableTwoFactor('password-1234')).resolves.toEqual({
      totpURI: '',
      backupCodes: [],
    })
  })

  it('invoca los endpoints de verificación y contraseña', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(jsonResponse({})))
    await verifyTotp('123456')
    await changePassword('password-1234', 'password-5678')
    await requestPasswordReset('a@b.co', 'http://localhost:3000/restablecer-contrasena')
    await resetPassword('password-5678', 'token')

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      '/api/auth/two-factor/verify-totp',
      '/api/auth/change-password',
      '/api/auth/request-password-reset',
      '/api/auth/reset-password',
    ])
  })

  it('devuelve la sesión o null', async () => {
    mocks.createBrowserApi.mockReturnValue({ get: mocks.get })
    mocks.get.mockResolvedValue({ data: { user: { id: 'u1' } } })

    await expect(fetchAdminSession()).resolves.toEqual({ user: { id: 'u1' } })

    mocks.get.mockRejectedValue(new HttpApiError('UNAUTHORIZED', 'nope', { status: 401 }))
    await expect(fetchAdminSession()).resolves.toBeNull()
  })

  it('entrega mensajes de error legibles', () => {
    expect(getAuthErrorMessage(new AuthClientError('Personalizado', null, 400))).toBe(
      'Personalizado',
    )
    expect(getAuthErrorMessage(new Error('x'))).toBe(
      'No fue posible conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.',
    )
  })
})
