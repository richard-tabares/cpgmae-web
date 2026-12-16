import type { ReactNode } from 'react'
import { PortalTheme } from '@/lib/theme/theme-provider'
import { getPortalTheme } from '@/lib/theme/theme.server'

export default async function InternalLayout({ children }: { children: ReactNode }) {
  const theme = await getPortalTheme('public')

  return (
    <PortalTheme portal="public" initialTheme={theme}>
      {children}
    </PortalTheme>
  )
}
