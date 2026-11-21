import type { Metadata } from 'next'
import Link from 'next/link'
import type { Report } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { getReports } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Rendición de cuentas',
  path: '/participa/rendicion-de-cuentas',
})

export default async function AccountabilityPage() {
  const result = await getReports({ pageSize: 20 }).catch(() => null)
  const reports = (result?.data ?? []) as Report[]

  return (
    <div className="flex flex-col gap-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Participa', href: '/participa' },
          { label: 'Rendición de cuentas' },
        ]}
      />
      <InstitutionalPageContent slug="rendicion-de-cuentas" title="Rendición de cuentas" />
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-h2 font-bold text-foreground">
          Informes de rendición de cuentas
        </h2>
        {reports.length === 0 ? (
          <p className="font-body text-body text-muted">No hay informes publicados.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {reports.map((report) => (
              <li key={report.id}>
                <Link
                  href={report.url}
                  className="font-body text-body font-semibold text-link hover:underline"
                >
                  {report.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
