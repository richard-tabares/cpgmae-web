import type { ReactNode } from 'react'
import type { PublicSettings } from '@cpgmae/contracts/content'
import { GovCoBar } from '@/components/layout/gov-co-bar'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { SkipLink } from '@/components/layout/skip-link'
import { getLayoutData } from '@/features/layout/api'
import type { NavItem } from '@/lib/navigation'

export function PublicShell({
  children,
  headerItems,
  footerItems,
  settings,
}: {
  children: ReactNode
  headerItems: NavItem[]
  footerItems: NavItem[]
  settings: PublicSettings
}) {
  return (
    <>
      <SkipLink />
      <GovCoBar />
      <SiteHeader items={headerItems} settings={settings} />
      <main id="contenido-principal" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8">
        {children}
      </main>
      <SiteFooter items={footerItems} settings={settings} />
    </>
  )
}

export async function PublicShellFromApi({ children }: { children: ReactNode }) {
  const { headerItems, footerItems, settings } = await getLayoutData()
  return (
    <PublicShell headerItems={headerItems} footerItems={footerItems} settings={settings}>
      {children}
    </PublicShell>
  )
}
