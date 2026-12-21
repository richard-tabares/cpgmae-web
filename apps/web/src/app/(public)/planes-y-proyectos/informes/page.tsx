import type { Metadata } from 'next'
import Link from 'next/link'
import type { Report } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { YearGroupSection } from '@/components/content/year-group'
import { EmptyState } from '@/components/ui/empty-state'
import { getAllReports } from '@/lib/api/content'
import { REPORT_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { groupByYear } from '@/lib/grouping'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Informes de gestión',
  path: '/planes-y-proyectos/informes',
})

export default async function ReportsPage() {
  const reports = (await getAllReports().catch(() => [])) as Report[]
  const groups = groupByYear(reports, (report) => report.year)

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
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <YearGroupSection key={group.year} year={group.year}>
              <ul className="flex flex-col gap-3">
                {group.items.map((report) => (
                  <li key={report.id} className="rounded-md border border-border bg-background p-4">
                    <p className="font-body text-body text-muted">
                      {labelFor(REPORT_TYPE_LABELS, report.type)} · {report.period}
                    </p>
                    <h3 className="font-heading text-h3 font-bold text-foreground">
                      <Link href={report.url} className="hover:underline focus-visible:focus-ring">
                        {report.title}
                      </Link>
                    </h3>
                    <p className="font-body text-body text-muted">
                      Publicado el {formatDate(report.publicationDate)}
                    </p>
                  </li>
                ))}
              </ul>
            </YearGroupSection>
          ))}
        </div>
      )}
    </div>
  )
}
