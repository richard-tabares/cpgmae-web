import type { Metadata } from 'next'
import Link from 'next/link'
import type { Report } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getReports } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Informes de gestión',
  path: '/planes-y-proyectos/informes',
})

export default async function ReportsPage() {
  const result = await getReports({ pageSize: 50 }).catch(() => null)
  const reports = (result?.data ?? []) as Report[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Informes' },
        ]}
      />
      <PageHeader title="Informes de gestión" />
      {reports.length === 0 ? (
        <EmptyState title="No hay informes publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report) => (
            <li key={report.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">
                {report.type} · {report.period}
              </p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={report.url} className="hover:underline focus-visible:focus-ring">
                  {report.title}
                </Link>
              </h2>
              <p className="font-body text-body text-muted">
                Publicado el {formatDate(report.publicationDate)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
