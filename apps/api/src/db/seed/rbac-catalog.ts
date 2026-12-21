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
  { key: 'users:read', resource: 'users', action: 'read', description: 'Consultar usuarios.' },
  { key: 'users:write', resource: 'users', action: 'write', description: 'Gestionar usuarios.' },
  { key: 'roles:read', resource: 'roles', action: 'read', description: 'Consultar roles.' },
  { key: 'roles:write', resource: 'roles', action: 'write', description: 'Gestionar roles.' },
  {
    key: 'permissions:read',
    resource: 'permissions',
    action: 'read',
    description: 'Consultar permisos.',
  },
  {
    key: 'permissions:write',
    resource: 'permissions',
    action: 'write',
    description: 'Gestionar permisos.',
  },
  { key: 'audit:read', resource: 'audit', action: 'read', description: 'Consultar auditoría.' },
  { key: 'media:read', resource: 'media', action: 'read', description: 'Consultar medios.' },
  { key: 'media:write', resource: 'media', action: 'write', description: 'Gestionar medios.' },
  { key: 'pages:read', resource: 'pages', action: 'read', description: 'Consultar páginas.' },
  { key: 'pages:write', resource: 'pages', action: 'write', description: 'Gestionar páginas.' },
  { key: 'news:read', resource: 'news', action: 'read', description: 'Consultar noticias.' },
  { key: 'news:write', resource: 'news', action: 'write', description: 'Gestionar noticias.' },
  { key: 'menus:read', resource: 'menus', action: 'read', description: 'Consultar menús.' },
  { key: 'menus:write', resource: 'menus', action: 'write', description: 'Gestionar menús.' },
  {
    key: 'settings:read',
    resource: 'settings',
    action: 'read',
    description: 'Consultar configuración.',
  },
  {
    key: 'settings:write',
    resource: 'settings',
    action: 'write',
    description: 'Gestionar configuración.',
  },
  {
    key: 'redirects:read',
    resource: 'redirects',
    action: 'read',
    description: 'Consultar redirecciones.',
  },
  {
    key: 'redirects:write',
    resource: 'redirects',
    action: 'write',
    description: 'Gestionar redirecciones.',
  },
  { key: 'events:read', resource: 'events', action: 'read', description: 'Consultar eventos.' },
  { key: 'events:write', resource: 'events', action: 'write', description: 'Gestionar eventos.' },
  { key: 'faqs:read', resource: 'faqs', action: 'read', description: 'Consultar FAQ.' },
  { key: 'faqs:write', resource: 'faqs', action: 'write', description: 'Gestionar FAQ.' },
  {
    key: 'directories:read',
    resource: 'directories',
    action: 'read',
    description: 'Consultar directorio institucional.',
  },
  {
    key: 'directories:write',
    resource: 'directories',
    action: 'write',
    description: 'Gestionar directorio institucional.',
  },
  {
    key: 'galleries:read',
    resource: 'galleries',
    action: 'read',
    description: 'Consultar galerías.',
  },
  {
    key: 'galleries:write',
    resource: 'galleries',
    action: 'write',
    description: 'Gestionar galerías.',
  },
  {
    key: 'transparency:read',
    resource: 'transparency',
    action: 'read',
    description: 'Consultar Transparencia.',
  },
  {
    key: 'transparency:write',
    resource: 'transparency',
    action: 'write',
    description: 'Gestionar Transparencia.',
  },
  { key: 'norms:read', resource: 'norms', action: 'read', description: 'Consultar normas.' },
  { key: 'norms:write', resource: 'norms', action: 'write', description: 'Gestionar normas.' },
  {
    key: 'contracts:read',
    resource: 'contracts',
    action: 'read',
    description: 'Consultar contratos.',
  },
  {
    key: 'contracts:write',
    resource: 'contracts',
    action: 'write',
    description: 'Gestionar contratos.',
  },
  { key: 'plans:read', resource: 'plans', action: 'read', description: 'Consultar planes.' },
  { key: 'plans:write', resource: 'plans', action: 'write', description: 'Gestionar planes.' },
  {
    key: 'budgets:read',
    resource: 'budgets',
    action: 'read',
    description: 'Consultar presupuestos.',
  },
  {
    key: 'budgets:write',
    resource: 'budgets',
    action: 'write',
    description: 'Gestionar presupuestos.',
  },
  { key: 'reports:read', resource: 'reports', action: 'read', description: 'Consultar informes.' },
  {
    key: 'reports:write',
    resource: 'reports',
    action: 'write',
    description: 'Gestionar informes.',
  },
  {
    key: 'projects:read',
    resource: 'projects',
    action: 'read',
    description: 'Consultar proyectos.',
  },
  {
    key: 'projects:write',
    resource: 'projects',
    action: 'write',
    description: 'Gestionar proyectos.',
  },
  {
    key: 'datasets:read',
    resource: 'datasets',
    action: 'read',
    description: 'Consultar datasets.',
  },
  {
    key: 'datasets:write',
    resource: 'datasets',
    action: 'write',
    description: 'Gestionar datasets.',
  },
  { key: 'pqrsd:read', resource: 'pqrsd', action: 'read', description: 'Consultar PQRSD.' },
  { key: 'pqrsd:write', resource: 'pqrsd', action: 'write', description: 'Gestionar PQRSD.' },
  { key: 'pqrsd:assign', resource: 'pqrsd', action: 'assign', description: 'Asignar PQRSD.' },
  { key: 'pqrsd:export', resource: 'pqrsd', action: 'export', description: 'Exportar PQRSD.' },
] as const satisfies readonly BasePermission[]

export type RoleSlug = (typeof SYSTEM_ROLES)[number]['slug']
export type PermissionKey = (typeof BASE_PERMISSIONS)[number]['key']

export const ROLE_PERMISSIONS = {
  admin: ['system:all'],
} as const satisfies Record<RoleSlug, readonly PermissionKey[]>

export const PERMISSION_KEYS = new Set<string>(BASE_PERMISSIONS.map((permission) => permission.key))
