// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookieGet = vi.hoisted(() => vi.fn())

vi.mock('next/headers', () => ({
  cookies: vi.fn(() => Promise.resolve({ get: cookieGet })),
}))

import { getPortalTheme } from './theme.server'

beforeEach(() => {
  cookieGet.mockReset()
})

describe('lectura de tema en servidor', () => {
  it('lee la cookie pública correspondiente', async () => {
    cookieGet.mockImplementation((name: string) =>
      name === 'cpgmae.theme.public' ? { value: 'dark' } : undefined,
    )

    await expect(getPortalTheme('public')).resolves.toBe('dark')
    expect(cookieGet).toHaveBeenCalledWith('cpgmae.theme.public')
  })

  it('lee la cookie administrativa de forma independiente', async () => {
    cookieGet.mockImplementation((name: string) =>
      name === 'cpgmae.theme.admin' ? { value: 'light' } : { value: 'dark' },
    )

    await expect(getPortalTheme('admin')).resolves.toBe('light')
    expect(cookieGet).toHaveBeenCalledWith('cpgmae.theme.admin')
  })

  it('usa claro cuando la cookie no existe o es inválida', async () => {
    cookieGet.mockReturnValue(undefined)
    await expect(getPortalTheme('public')).resolves.toBe('light')

    cookieGet.mockReturnValue({ value: 'invalido' })
    await expect(getPortalTheme('admin')).resolves.toBe('light')
  })
})
