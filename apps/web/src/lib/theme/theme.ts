import { z } from 'zod'

export const themeSchema = z.enum(['light', 'dark'])
export type Theme = z.infer<typeof themeSchema>

export const portalSchema = z.enum(['public', 'admin'])
export type Portal = z.infer<typeof portalSchema>

export const THEME_COOKIE_NAMES = {
  public: 'cpgmae.theme.public',
  admin: 'cpgmae.theme.admin',
} as const satisfies Record<Portal, string>

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export function parseThemeCookie(value: string | undefined): Theme {
  const parsed = themeSchema.safeParse(value)
  return parsed.success ? parsed.data : 'light'
}

export function writeThemeCookie(portal: Portal, theme: Theme): boolean {
  if (typeof document === 'undefined') return false

  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${THEME_COOKIE_NAMES[portal]}=${theme}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`
    return true
  } catch {
    return false
  }
}
