'use client'

import { usePathname } from 'next/navigation'
import { SearchLauncher } from '@/features/search/search-launcher'
import { EMPTY_SEARCH_FORM_VALUES } from '@/features/search/search-query'

const ACTION_TRIGGER_CLASS =
  'inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring'

export function TransparencySearch({ variant = 'bar' }: { variant?: 'bar' | 'action' }) {
  const pathname = usePathname()

  return (
    <SearchLauncher
      key={pathname}
      urlValues={EMPTY_SEARCH_FORM_VALUES}
      {...(variant === 'action'
        ? { triggerClassName: ACTION_TRIGGER_CLASS, idleTextClassName: 'truncate' }
        : {})}
    />
  )
}
