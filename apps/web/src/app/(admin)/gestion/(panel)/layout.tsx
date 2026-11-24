import type { ReactNode } from 'react'
import { AdminShell } from '@/components/layout/admin-shell'
import { requireAdminSession } from '@/lib/auth/guards'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireAdminSession()
  return <AdminShell session={session}>{children}</AdminShell>
}
