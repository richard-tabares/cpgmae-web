'use client'

import { useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import type { SearchFormValues } from './search-query'
import { SearchPanel } from './search-panel'
import { useSearchSession } from './use-search-session'

const DEFAULT_TRIGGER_CLASS =
  'flex min-h-11 w-full items-center gap-2 rounded-md border border-border-control bg-background px-3 py-2 text-left font-body text-body focus-visible:focus-ring'

export type SearchLauncherProps = {
  urlValues: SearchFormValues
  triggerClassName?: string
  placeholder?: string
  idleTextClassName?: string
}

export function SearchLauncher({
  urlValues,
  triggerClassName = DEFAULT_TRIGGER_CLASS,
  placeholder = 'Buscar en el portal',
  idleTextClassName = 'truncate text-muted',
}: SearchLauncherProps) {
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
        aria-label={currentTerm.length > 0 ? `${placeholder}: ${currentTerm}` : placeholder}
        onClick={handleOpen}
        className={triggerClassName}
      >
        <Icon icon={Search} decorative size="sm" className="shrink-0 text-muted" />
        <span
          className={currentTerm.length > 0 ? 'truncate text-foreground' : idleTextClassName}
        >
          {currentTerm.length > 0 ? currentTerm : placeholder}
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
