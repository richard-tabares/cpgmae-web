import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { PublicSettings } from '@cpgmae/contracts/content'
import { HeaderSearch } from '@/features/search/header-search'
import { SiteNavigation } from '@/components/layout/site-navigation'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { APP_NAME } from '@/lib/app-info'
import { readStringSetting } from '@/features/layout/api'
import type { NavItem } from '@/lib/navigation'

export function SiteHeader({ items, settings }: { items: NavItem[]; settings: PublicSettings }) {
  const siteName = readStringSetting(settings, 'site.name') ?? APP_NAME

  return (
    <header className="relative border-b border-border bg-page">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-sm focus-visible:focus-ring"
          >
            <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-neutral-0 p-1">
              <Image
                src="/assets/cpgmae/logo-origen.png"
                alt={`Logotipo de ${siteName}`}
                width={56}
                height={56}
                className="h-14 w-14 object-contain"
              />
            </span>
            <span className="font-heading text-h3 font-bold text-foreground">{siteName}</span>
          </Link>
        </div>
        <div className="flex flex-col gap-3 lg:items-end">
          <div className="flex w-full items-center gap-3 lg:justify-end">
            <div className="min-w-0 flex-1 lg:max-w-sm">
              <Suspense
                fallback={
                  <div
                    aria-hidden="true"
                    className="min-h-11 w-full rounded-md border border-border-control bg-background"
                  />
                }
              >
                <HeaderSearch />
              </Suspense>
            </div>
            <ThemeToggle />
          </div>
          <SiteNavigation items={items} />
        </div>
      </div>
    </header>
  )
}
