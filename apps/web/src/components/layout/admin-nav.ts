import type { AuthMeData } from '@cpgmae/contracts/auth'
import { hasPermission } from '@/features/admin/permissions'

export type AdminIconName =
  | 'dashboard'
  | 'page'
  | 'news'
  | 'document'
  | 'media'
  | 'gallery'
  | 'event'
  | 'faq'
  | 'participate'
  | 'menu'
  | 'settings'
  | 'redirect'
  | 'norm'
  | 'contract'
  | 'plan'
  | 'budget'
  | 'report'
  | 'project'
  | 'dataset'
  | 'users'
  | 'roles'
  | 'audit'
  | 'pqrsd'
  | 'compliance'
  | 'transparency'

export type AdminNavItem = {
  href: string
  label: string
  icon: AdminIconName
  permission?: string
}

export type AdminNavGroup = {
  label: string
  items: AdminNavItem[]
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: 'Panel',
    items: [{ href: '/gestion', label: 'Inicio', icon: 'dashboard' }],
  },
  {
    label: 'Contenido',
    items: [
      { href: '/gestion/contenido/paginas', label: 'Páginas', icon: 'page', permission: 'pages:read' },
      { href: '/gestion/contenido/noticias', label: 'Noticias', icon: 'news', permission: 'news:read' },
      { href: '/gestion/contenido/documentos', label: 'Documentos', icon: 'document', permission: 'documents:read' },
      { href: '/gestion/contenido/medios', label: 'Medios', icon: 'media', permission: 'media:read' },
      { href: '/gestion/contenido/galerias', label: 'Galerías', icon: 'gallery', permission: 'galleries:read' },
      { href: '/gestion/contenido/eventos', label: 'Eventos', icon: 'event', permission: 'events:read' },
      { href: '/gestion/contenido/faqs', label: 'Preguntas frecuentes', icon: 'faq', permission: 'faqs:read' },
      { href: '/gestion/contenido/participa', label: 'Participación', icon: 'participate', permission: 'pages:read' },
    ],
  },
  {
    label: 'Configuración',
    items: [
      { href: '/gestion/configuracion/menus', label: 'Menús', icon: 'menu', permission: 'menus:read' },
      { href: '/gestion/configuracion/ajustes', label: 'Ajustes', icon: 'settings', permission: 'settings:read' },
      { href: '/gestion/configuracion/redirecciones', label: 'Redirecciones', icon: 'redirect', permission: 'redirects:read' },
    ],
  },
  {
    label: 'Normatividad y contratación',
    items: [
      { href: '/gestion/normatividad/normas', label: 'Normas', icon: 'norm', permission: 'norms:read' },
      { href: '/gestion/normatividad/comentarios', label: 'Proyectos normativos', icon: 'norm', permission: 'norms:read' },
      { href: '/gestion/normatividad/contratos', label: 'Contratos y convenios', icon: 'contract', permission: 'contracts:read' },
    ],
  },
  {
    label: 'Planeación y proyectos',
    items: [
      { href: '/gestion/planeacion/planes', label: 'Planes', icon: 'plan', permission: 'plans:read' },
      { href: '/gestion/planeacion/presupuestos', label: 'Presupuestos', icon: 'budget', permission: 'budgets:read' },
      { href: '/gestion/planeacion/informes', label: 'Informes', icon: 'report', permission: 'reports:read' },
      { href: '/gestion/planeacion/proyectos', label: 'Proyectos', icon: 'project', permission: 'projects:read' },
      { href: '/gestion/planeacion/datasets', label: 'Datos abiertos', icon: 'dataset', permission: 'datasets:read' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { href: '/gestion/usuarios', label: 'Usuarios', icon: 'users', permission: 'users:read' },
      { href: '/gestion/roles', label: 'Roles y permisos', icon: 'roles', permission: 'roles:read' },
      { href: '/gestion/auditoria', label: 'Auditoría', icon: 'audit', permission: 'audit:read' },
    ],
  },
  {
    label: 'PQRSD',
    items: [{ href: '/gestion/pqrsd', label: 'Bandeja', icon: 'pqrsd', permission: 'pqrsd:read' }],
  },
  {
    label: 'Cumplimiento',
    items: [
      { href: '/gestion/reportes', label: 'Reportes', icon: 'compliance', permission: 'reports:read' },
      {
        href: '/gestion/transparencia',
        label: 'Transparencia',
        icon: 'transparency',
        permission: 'transparency:read',
      },
    ],
  },
]

export function filterAdminNav(session: AuthMeData): AdminNavGroup[] {
  return ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.permission === undefined || hasPermission(session, item.permission),
    ),
  })).filter((group) => group.items.length > 0)
}
