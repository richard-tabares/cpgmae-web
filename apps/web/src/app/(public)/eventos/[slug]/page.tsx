import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { MediaImage } from '@/components/content/media-image'
import { PageHeader } from '@/components/content/page-header'
import { RichText } from '@/components/content/rich-text'
import { getEvent } from '@/lib/api/content'
import { EVENT_STATUS_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate, formatDateTime } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const event = await orNotFound(getEvent(slug))
  if (event === null)
    return buildMetadata({ title: 'Evento no encontrado', path: `/eventos/${slug}` })
  return buildMetadata({ title: event.title, description: event.descriptionText, path: event.url })
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params
  const event = await orNotFound(getEvent(slug))
  if (event === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Agenda', href: '/atencion-y-servicios/citas' },
          { label: event.title },
        ]}
      />
      <PageHeader
        title={event.title}
        description={event.allDay ? formatDate(event.startAt) : formatDateTime(event.startAt)}
      />
      <dl className="grid gap-2 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        <div>
          <dt className="font-semibold">Inicio</dt>
          <dd>{formatDateTime(event.startAt)}</dd>
        </div>
        <div>
          <dt className="font-semibold">Fin</dt>
          <dd>{formatDateTime(event.endAt)}</dd>
        </div>
        <div>
          <dt className="font-semibold">Lugar</dt>
          <dd>{event.location ?? 'No registra'}</dd>
        </div>
        <div>
          <dt className="font-semibold">Estado</dt>
          <dd>{labelFor(EVENT_STATUS_LABELS, event.status)}</dd>
        </div>
      </dl>
      {event.coverMediaId === null ? null : (
        <div className="aspect-video overflow-hidden rounded-md border border-border">
          <MediaImage mediaId={event.coverMediaId} alt={event.title} size={1280} />
        </div>
      )}
      {event.descriptionHtml === null ? null : (
        <RichText html={event.descriptionHtml} className="max-w-none" />
      )}
      {event.virtualUrl === null ? null : (
        <a
          href={event.virtualUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Ingresar al evento virtual
        </a>
      )}
    </div>
  )
}
