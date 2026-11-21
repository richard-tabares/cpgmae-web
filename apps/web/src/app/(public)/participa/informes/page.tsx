import type { Metadata } from 'next'
import Link from 'next/link'
import type { Report } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getReports } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Informes de participación',
  path: '/participa/informes',
})

export default async function ParticipationReportsPage() {
  const result = await getReports({ pageSize: 20 }).catch(() => null)
  const reports = (result?.data ?? []) as Report[]

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Participa', href: '/participa' }, { label: 'Informes de participación' }]} />
      <PageHeader title="Informes de participación" />
      {reports.length === 0 ? (
        <EmptyState title="No hay informes publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report) => (
            <li key={report.id}>
              <Link href={report.url} className="font-body text-body font-semibold text-link hover:underline">{report.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
