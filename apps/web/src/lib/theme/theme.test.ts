import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_COOKIE_NAMES, parseThemeCookie, writeThemeCookie } from './theme'

function clearThemeCookies() {
  for (const name of Object.values(THEME_COOKIE_NAMES)) {
    document.cookie = `${name}=; Path=/; Max-Age=0`
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  clearThemeCookies()
})

describe('preferencia de tema', () => {
  it('resuelve claro cuando no hay preferencia', () => {
    expect(parseThemeCookie(undefined)).toBe('light')
  })

  it('acepta los temas válidos e ignora valores inválidos', () => {
    expect(parseThemeCookie('light')).toBe('light')
    expect(parseThemeCookie('dark')).toBe('dark')
    expect(parseThemeCookie('oscuro')).toBe('light')
    expect(parseThemeCookie('')).toBe('light')
  })

  it('mantiene cookies independientes por portal', () => {
    expect(THEME_COOKIE_NAMES.public).not.toBe(THEME_COOKIE_NAMES.admin)

    expect(writeThemeCookie('public', 'dark')).toBe(true)
    expect(document.cookie).toContain(`${THEME_COOKIE_NAMES.public}=dark`)
    expect(document.cookie).not.toContain(`${THEME_COOKIE_NAMES.admin}=`)

    expect(writeThemeCookie('admin', 'light')).toBe(true)
    expect(document.cookie).toContain(`${THEME_COOKIE_NAMES.admin}=light`)
    expect(document.cookie).toContain(`${THEME_COOKIE_NAMES.public}=dark`)
  })

  it('no falla cuando el almacenamiento del navegador bloquea la escritura', () => {
    vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {
      throw new Error('almacenamiento bloqueado')
    })

    expect(writeThemeCookie('public', 'dark')).toBe(false)
  })
})
