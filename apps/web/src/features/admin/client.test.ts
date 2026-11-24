import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminMutate, adminMutateVoid } from './client'

const mocks = vi.hoisted(() => ({
  getCsrfToken: vi.fn(),
  createBrowserApi: vi.fn(),
}))

vi.mock('@/lib/api/csrf', () => ({
  getCsrfToken: mocks.getCsrfToken,
  csrfHeaders: (token: string) => ({ 'x-csrf-token': token }),
}))

vi.mock('@/lib/api/client', () => ({
  createBrowserApi: mocks.createBrowserApi,
}))

afterEach(() => {
  vi.clearAllMocks()
})

describe('adminMutate', () => {
  it('envía el token CSRF y devuelve los datos', async () => {
    const api = { id: 'api' }
    mocks.createBrowserApi.mockReturnValue(api)
    mocks.getCsrfToken.mockResolvedValue('token-1')

    const result = await adminMutate((received, headers) => {
      expect(received).toBe(api)
      expect(headers).toEqual({ 'x-csrf-token': 'token-1' })
      return Promise.resolve({ ok: true })
    })

    expect(result).toEqual({ ok: true })
  })

  it('reintenta cuando falla el CSRF', async () => {
    const api = { id: 'api' }
    mocks.createBrowserApi.mockReturnValue(api)
    mocks.getCsrfToken.mockResolvedValueOnce('old').mockResolvedValueOnce('new')

    let calls = 0
    const result = await adminMutate(() => {
      calls += 1
      if (calls === 1) return Promise.reject(new Error('Invalid CSRF token'))
      return Promise.resolve('ok')
    })

    expect(calls).toBe(2)
    expect(result).toBe('ok')
  })

  it('falla si el servicio no devuelve datos', async () => {
    mocks.createBrowserApi.mockReturnValue({})
    mocks.getCsrfToken.mockResolvedValue('token')

    await expect(adminMutate(() => Promise.resolve(null))).rejects.toThrow(
      'El servicio no devolvió datos.',
    )
  })

  it('propaga errores que no son de CSRF', async () => {
    mocks.createBrowserApi.mockReturnValue({})
    mocks.getCsrfToken.mockResolvedValue('token')

    await expect(adminMutate(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom')
  })
})

describe('adminMutateVoid', () => {
  it('acepta una respuesta vacía', async () => {
    mocks.createBrowserApi.mockReturnValue({})
    mocks.getCsrfToken.mockResolvedValue('token')

    await expect(adminMutateVoid(() => Promise.resolve(null))).resolves.toBeUndefined()
  })
})
