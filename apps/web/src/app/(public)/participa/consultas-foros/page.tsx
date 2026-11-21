import type { Metadata } from 'next'
import Link from 'next/link'
import type { Event } from '@cpgmae/contracts/content'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getEvents } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Consultas y foros',
  path: '/participa/consultas-foros',
})

export default async function ForumsPage() {
  const result = await getEvents({ pageSize: 20 }).catch(() => null)
  const events = (result?.data ?? []) as Event[]

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Participa', href: '/participa' }, { label: 'Consultas y foros' }]} />
      <PageHeader title="Consultas y foros" description="Espacios de consulta y diálogo con la ciudadanía." />
      {events.length === 0 ? (
        <EmptyState title="No hay consultas o foros publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted"><time dateTime={event.startAt}>{formatDate(event.startAt)}</time></p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={event.url} className="hover:underline focus-visible:focus-ring">{event.title}</Link>
              </h2>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
