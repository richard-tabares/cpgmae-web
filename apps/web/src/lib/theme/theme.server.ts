import { cookies } from 'next/headers'
import { THEME_COOKIE_NAMES, parseThemeCookie, type Portal, type Theme } from './theme'

export async function getPortalTheme(portal: Portal): Promise<Theme> {
  const cookieStore = await cookies()
  return parseThemeCookie(cookieStore.get(THEME_COOKIE_NAMES[portal])?.value)
}
