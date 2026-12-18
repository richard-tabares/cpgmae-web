import type { Metadata } from 'next'
import Link from 'next/link'
import type { Event } from '@cpgmae/contracts/content'
import { PageHeader } from '@/components/content/page-header'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { EventCalendarSections } from '@/features/events/event-list'
import { getEvents } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Agenda de actividades',
  path: '/eventos',
})

type SearchParams = Promise<Record<string, string | string[] | undefined>>
const PAGE_SIZE = 20

function value(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = params[key]
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined
}

function pageValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
): number {
  const parsed = Number(value(params, key) ?? '1')
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

function Pagination({
  page,
  totalPages,
  hrefForPage,
  label,
}: {
  page: number
  totalPages: number
  hrefForPage: (page: number) => string
  label: string
}) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label={label} className="flex items-center justify-between">
      {page > 1 ? (
        <Link
          href={hrefForPage(page - 1)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="font-body text-body text-muted">
        Página {page} de {totalPages}
      </span>
      {page < totalPages ? (
        <Link
          href={hrefForPage(page + 1)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Siguiente
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const upcomingPage = pageValue(params, 'proximasPage')
  const pastPage = pageValue(params, 'pasadasPage')
  const [upcomingResult, pastResult] = await Promise.allSettled([
    getEvents({ period: 'upcoming', page: upcomingPage, pageSize: PAGE_SIZE }),
    getEvents({ period: 'past', page: pastPage, pageSize: PAGE_SIZE }),
  ])
  const upcoming =
    upcomingResult.status === 'fulfilled' ? (upcomingResult.value.data as Event[]) : []
  const past = pastResult.status === 'fulfilled' ? (pastResult.value.data as Event[]) : []
  const upcomingMeta = upcomingResult.status === 'fulfilled' ? upcomingResult.value.meta : undefined
  const pastMeta = pastResult.status === 'fulfilled' ? pastResult.value.meta : undefined

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Agenda' }]} />
      <PageHeader
        title="Agenda de actividades"
        description="Consulta las próximas actividades y las actividades realizadas por la Corporación."
      />
      <EventCalendarSections
        upcoming={upcoming}
        past={past}
        headingLevel={2}
        upcomingPagination={
          upcomingMeta === undefined ? null : (
            <Pagination
              page={upcomingMeta.page}
              totalPages={upcomingMeta.totalPages}
              label="Paginación de actividades próximas"
              hrefForPage={(page) =>
                `/eventos?proximasPage=${page}&pasadasPage=${pastPage}`
              }
            />
          )
        }
        pastPagination={
          pastMeta === undefined ? null : (
            <Pagination
              page={pastMeta.page}
              totalPages={pastMeta.totalPages}
              label="Paginación de actividades pasadas"
              hrefForPage={(page) =>
                `/eventos?proximasPage=${upcomingPage}&pasadasPage=${page}`
              }
            />
          )
        }
      />
    </div>
  )
}
