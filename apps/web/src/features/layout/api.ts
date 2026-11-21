import type { MenuTreeNode, PublicMenu, PublicSettings } from '@cpgmae/contracts/content'
import { publicMenuResponseSchema, publicSettingsResponseSchema } from '@cpgmae/contracts/content'
import { createServerApi } from '@/lib/api/server'
import { MAIN_NAVIGATION, type NavItem } from '@/lib/navigation'

export function menuToNavItems(nodes: MenuTreeNode[]): NavItem[] {
  return nodes
    .filter((node) => node.visible)
    .map((node) => ({
      label: node.label,
      href: node.url,
      ...(node.children.length === 0 ? {} : { children: menuToNavItems(node.children) }),
    }))
}

export async function getPublicMenu(location: 'header' | 'footer'): Promise<PublicMenu | null> {
  try {
    const api = await createServerApi({ tags: ['menus', `menu:${location}`] })
    const response = await api.get(`/menus/${location}`, publicMenuResponseSchema)
    return response?.data ?? null
  } catch {
    return null
  }
}

export async function getPublicSettings(): Promise<PublicSettings> {
  try {
    const api = await createServerApi({ tags: ['settings'] })
    const response = await api.get('/settings/public', publicSettingsResponseSchema)
    return response?.data ?? {}
  } catch {
    return {}
  }
}

export async function getLayoutData(): Promise<{
  headerItems: NavItem[]
  footerItems: NavItem[]
  settings: PublicSettings
}> {
  const [header, footer, settings] = await Promise.allSettled([
    getPublicMenu('header'),
    getPublicMenu('footer'),
    getPublicSettings(),
  ])

  const headerMenu = header.status === 'fulfilled' ? header.value : null
  const footerMenu = footer.status === 'fulfilled' ? footer.value : null

  return {
    headerItems:
      headerMenu === null || headerMenu.tree.length === 0
        ? MAIN_NAVIGATION
        : menuToNavItems(headerMenu.tree),
    footerItems:
      footerMenu === null || footerMenu.tree.length === 0
        ? MAIN_NAVIGATION
        : menuToNavItems(footerMenu.tree),
    settings: settings.status === 'fulfilled' ? settings.value : {},
  }
}

export function readSetting(settings: PublicSettings, key: string): unknown {
  return settings[key]
}

export function readStringSetting(settings: PublicSettings, key: string): string | undefined {
  const value = settings[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

export function readStringArraySetting(settings: PublicSettings, key: string): string[] {
  const value = settings[key]
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0)
}
