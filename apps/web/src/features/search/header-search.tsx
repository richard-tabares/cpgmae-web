'use client'

import { useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { readSearchFormValues, type SearchFormValues } from './search-query'
import { SearchPanel } from './search-panel'
import { useSearchSession } from './use-search-session'

function HeaderSearchInner({ urlValues }: { urlValues: SearchFormValues }) {
  const session = useSearchSession(urlValues)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const currentTerm = urlValues.q.trim()

  function handleOpen() {
    session.syncFromUrl()
    setOpen(true)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          currentTerm.length > 0 ? `Buscar en el portal: ${currentTerm}` : 'Buscar en el portal'
        }
        onClick={handleOpen}
        className="flex min-h-11 w-full items-center gap-2 rounded-md border border-border-control bg-background px-3 py-2 text-left font-body text-body focus-visible:focus-ring"
      >
        <Icon icon={Search} decorative size="sm" className="shrink-0 text-muted" />
        <span className={currentTerm.length > 0 ? 'truncate text-foreground' : 'truncate text-muted'}>
          {currentTerm.length > 0 ? currentTerm : 'Buscar en el portal'}
        </span>
      </button>
      <SearchPanel
        open={open}
        onClose={() => setOpen(false)}
        session={session}
        triggerRef={triggerRef}
      />
    </>
  )
}

export function HeaderSearch() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const urlValues = readSearchFormValues(searchParams)
  return <HeaderSearchInner key={pathname} urlValues={urlValues} />
}
