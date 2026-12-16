import type { ReactNode } from 'react'
import { PublicShellFromApi } from '@/components/layout/public-shell'

export const dynamic = 'force-dynamic'

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicShellFromApi>{children}</PublicShellFromApi>
}
