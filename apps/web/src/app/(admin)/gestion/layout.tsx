import type { ReactNode } from 'react'
import { requireSession } from '@/lib/auth/guards'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireSession()
  return <>{children}</>
}
