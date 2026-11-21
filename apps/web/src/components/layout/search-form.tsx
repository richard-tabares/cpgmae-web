import { Search } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import { VisuallyHidden } from '@/components/ui/visually-hidden'

export function SearchForm({
  defaultValue,
  section,
  compact = false,
}: {
  defaultValue?: string
  section?: string
  compact?: boolean
}) {
  return (
    <form action="/buscar" method="get" role="search" className="flex w-full items-end gap-2">
      <div className="flex-1">
        <label htmlFor={compact ? 'header-search' : 'page-search'} className="sr-only">
          Buscar en el portal
        </label>
        <input
          id={compact ? 'header-search' : 'page-search'}
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder="Buscar en el portal"
          className="min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground placeholder:text-muted focus-visible:focus-ring"
        />
        {section === undefined ? null : <input type="hidden" name="section" value={section} />}
      </div>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
      >
        <Icon icon={Search} decorative size="sm" />
        <VisuallyHidden>Buscar</VisuallyHidden>
      </button>
    </form>
  )
}
