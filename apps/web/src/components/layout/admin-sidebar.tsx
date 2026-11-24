'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowRightLeft,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Database,
  FileSignature,
  FileText,
  FolderKanban,
  FolderOpen,
  Gauge,
  HelpCircle,
  Image,
  Images,
  Inbox,
  Landmark,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  Newspaper,
  Scale,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { AdminIconName, AdminNavGroup } from './admin-nav'

const ICONS: Record<AdminIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  page: FileText,
  news: Newspaper,
  document: FolderOpen,
  media: Image,
  gallery: Images,
  event: CalendarDays,
  faq: HelpCircle,
  participate: MessagesSquare,
  menu: Menu,
  settings: Settings,
  redirect: ArrowRightLeft,
  norm: Scale,
  contract: FileSignature,
  plan: ClipboardList,
  budget: Wallet,
  report: BarChart3,
  project: FolderKanban,
  dataset: Database,
  users: Users,
  roles: ShieldCheck,
  audit: ScrollText,
  pqrsd: Inbox,
  compliance: Gauge,
  transparency: Landmark,
}

export function AdminSidebar({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div className="lg:w-64 lg:shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="admin-nav"
        onClick={() => setOpen((value) => !value)}
        className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control bg-background px-3 py-2 font-body text-body font-semibold focus-visible:focus-ring lg:hidden"
      >
        <Icon icon={open ? X : Menu} decorative />
        {open ? 'Cerrar menú' : 'Abrir menú'}
      </button>
      <nav
        id="admin-nav"
        aria-label="Navegación del panel"
        className={cn(
          'flex flex-col gap-5 rounded-md border border-border bg-background p-4',
          open ? 'flex' : 'hidden lg:flex',
        )}
      >
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className="px-2 font-body text-body font-semibold uppercase tracking-wide text-muted">
              {group.label}
            </p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const active =
                  item.href === '/gestion'
                    ? pathname === '/gestion'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-2 rounded-md px-2 py-2 font-body text-body focus-visible:focus-ring',
                        active
                          ? 'bg-surface font-semibold text-link'
                          : 'text-foreground hover:bg-surface',
                      )}
                    >
                      <Icon icon={ICONS[item.icon]} decorative size="sm" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  )
}
