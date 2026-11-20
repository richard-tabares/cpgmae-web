export type SystemRole = {
  slug: string
  name: string
  description: string
}

export type BasePermission = {
  key: string
  resource: string
  action: string
  description: string
}

export const SYSTEM_ROLES = [
  {
    slug: 'admin',
    name: 'Administrador',
    description: 'Gestiona y administra el portal.',
  },
] as const satisfies readonly SystemRole[]

export const BASE_PERMISSIONS = [
  { key: 'system:all', resource: 'system', action: 'all', description: 'Acceso total.' },
] as const satisfies readonly BasePermission[]

export type RoleSlug = (typeof SYSTEM_ROLES)[number]['slug']
export type PermissionKey = (typeof BASE_PERMISSIONS)[number]['key']

export const ROLE_PERMISSIONS = {
  admin: ['system:all'],
} as const satisfies Record<RoleSlug, readonly PermissionKey[]>

export const PERMISSION_KEYS = new Set<string>(BASE_PERMISSIONS.map((permission) => permission.key))
