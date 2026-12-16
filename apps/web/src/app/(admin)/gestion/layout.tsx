import type { ReactNode } from 'react'
import { requireSession } from '@/lib/auth/guards'
import { PortalTheme } from '@/lib/theme/theme-provider'
import { getPortalTheme } from '@/lib/theme/theme.server'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireSession()
  const theme = await getPortalTheme('admin')
  return (
    <PortalTheme portal="admin" initialTheme={theme}>
      {children}
    </PortalTheme>
  )
}
