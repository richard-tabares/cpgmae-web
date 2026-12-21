import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Event } from '@cpgmae/contracts/content'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { EVENT_STATUS_LABELS } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'

function statusBadge(status: Event['status']): { label: string; variant: BadgeVariant } | null {
  if (status === 'ongoing') return { label: EVENT_STATUS_LABELS.ongoing, variant: 'info' }
  if (status === 'past') return { label: EVENT_STATUS_LABELS.past, variant: 'neutral' }
  return null
}

export function EventList({ items }: { items: Event[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((event) => {
        const badge = statusBadge(event.status)
        return (
          <li key={event.id} className="rounded-md border border-border bg-background p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-body text-body text-muted">
                <time dateTime={event.startAt}>{formatDate(event.startAt)}</time>
              </p>
              {badge === null ? null : <Badge variant={badge.variant}>{badge.label}</Badge>}
            </div>
            <Link
              href={event.url}
              className="font-body text-body font-semibold text-link hover:underline"
            >
              {event.title}
            </Link>
            {event.location === null ? null : (
              <p className="font-body text-body text-muted">{event.location}</p>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export type EventCalendarSectionsProps = {
  upcoming: Event[]
  past: Event[]
  headingLevel?: 2 | 3
  upcomingPagination?: ReactNode
  pastPagination?: ReactNode
}

export function EventCalendarSections({
  upcoming,
  past,
  headingLevel = 2,
  upcomingPagination,
  pastPagination,
}: EventCalendarSectionsProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'

  if (upcoming.length === 0 && past.length === 0) {
    return <EmptyState title="No hay actividades registradas" headingLevel={headingLevel} />
  }

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length === 0 ? null : (
        <section aria-labelledby="eventos-proximas" className="flex flex-col gap-3">
          <Heading id="eventos-proximas" className="font-heading text-h3 font-bold text-foreground">
            Próximas
          </Heading>
          <EventList items={upcoming} />
          {upcomingPagination}
        </section>
      )}
      {past.length === 0 ? null : (
        <section aria-labelledby="eventos-pasadas" className="flex flex-col gap-3">
          <Heading id="eventos-pasadas" className="font-heading text-h3 font-bold text-foreground">
            Actividades pasadas
          </Heading>
          <EventList items={past} />
          {pastPagination}
        </section>
      )}
    </div>
  )
}
