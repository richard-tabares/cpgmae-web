import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Icon } from '@/components/ui/icon'

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number
  totalPages: number
  buildHref: (page: number) => string
}) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Paginación" className="mt-8 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link
          href={buildHref(page - 1)}
          rel="prev"
          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border-control px-3 py-2 font-body text-body font-semibold text-foreground focus-visible:focus-ring"
        >
          <Icon icon={ChevronLeft} decorative size="sm" />
          Anterior
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <p className="font-body text-body text-muted">
        Página {page} de {totalPages}
      </p>
      {page < totalPages ? (
        <Link
          href={buildHref(page + 1)}
          rel="next"
          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border-control px-3 py-2 font-body text-body font-semibold text-foreground focus-visible:focus-ring"
        >
          Siguiente
          <Icon icon={ChevronRight} decorative size="sm" />
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  )
}
