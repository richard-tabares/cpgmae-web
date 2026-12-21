import type { AuthMeData } from '@cpgmae/contracts/auth'
import { describe, expect, it } from 'vitest'
import { ADMIN_NAV, filterAdminNav } from './admin-nav'

function makeSession(permissions: string[]): AuthMeData {
  return {
    user: {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Admin',
      email: 'admin@example.com',
      emailVerified: true,
      image: null,
      twoFactorEnabled: true,
    },
    session: {
      id: '00000000-0000-4000-8000-000000000002',
      createdAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-02T00:00:00.000Z',
    },
    roles: ['admin'],
    permissions,
    mfaRequired: false,
    mustChangePassword: false,
  }
}

describe('ADMIN_NAV', () => {
  it('ubica la sección Configuración al final con todos sus ítems en orden', () => {
    const lastGroup = ADMIN_NAV.at(-1)

    expect(lastGroup?.label).toBe('Configuración')
    expect(lastGroup?.items.map((item) => item.label)).toEqual([
      'Menús',
      'Ajustes',
      'Redirecciones',
      'Usuarios',
      'Roles y permisos',
      'Auditoría',
    ])
  })

  it('conserva rutas y permisos de cada ítem de Configuración', () => {
    const configGroup = ADMIN_NAV.find((group) => group.label === 'Configuración')

    expect(configGroup?.items).toEqual([
      { href: '/gestion/configuracion/menus', label: 'Menús', icon: 'menu', permission: 'menus:read' },
      { href: '/gestion/configuracion/ajustes', label: 'Ajustes', icon: 'settings', permission: 'settings:read' },
      { href: '/gestion/configuracion/redirecciones', label: 'Redirecciones', icon: 'redirect', permission: 'redirects:read' },
      { href: '/gestion/usuarios', label: 'Usuarios', icon: 'users', permission: 'users:read' },
      { href: '/gestion/roles', label: 'Roles y permisos', icon: 'roles', permission: 'roles:read' },
      { href: '/gestion/auditoria', label: 'Auditoría', icon: 'audit', permission: 'audit:read' },
    ])
  })

  it('ubica Directorio institucional en Contenido después de Participación', () => {
    const contentGroup = ADMIN_NAV.find((group) => group.label === 'Contenido')

    expect(contentGroup?.items.slice(-2)).toEqual([
      {
        href: '/gestion/contenido/participa',
        label: 'Participación',
        icon: 'participate',
        permission: 'pages:read',
      },
      {
        href: '/gestion/contenido/directorio',
        label: 'Directorio institucional',
        icon: 'directory',
        permission: 'directories:read',
      },
    ])
  })

  it('no muestra una sección Administración separada', () => {
    expect(ADMIN_NAV.some((group) => group.label === 'Administración')).toBe(false)
  })
})

describe('filterAdminNav', () => {
  it('muestra solo los ítems permitidos de Configuración', () => {
    const groups = filterAdminNav(makeSession(['menus:read']))
    const configGroup = groups.find((group) => group.label === 'Configuración')

    expect(configGroup?.items.map((item) => item.label)).toEqual(['Menús'])
  })

  it('muestra solo los ítems de administración cuando la sesión solo tiene esos permisos', () => {
    const groups = filterAdminNav(makeSession(['users:read', 'roles:read', 'audit:read']))
    const configGroup = groups.find((group) => group.label === 'Configuración')

    expect(configGroup?.items.map((item) => item.label)).toEqual([
      'Usuarios',
      'Roles y permisos',
      'Auditoría',
    ])
  })

  it('oculta la sección Configuración si no hay permisos sobre ningún ítem', () => {
    const groups = filterAdminNav(makeSession([]))

    expect(groups.some((group) => group.label === 'Configuración')).toBe(false)
  })

  it('muestra Directorio institucional solo con permiso de lectura', () => {
    const groups = filterAdminNav(makeSession(['directories:read']))
    const contentGroup = groups.find((group) => group.label === 'Contenido')

    expect(contentGroup?.items.map((item) => item.label)).toEqual([
      'Directorio institucional',
    ])
  })
})
