import type { Metadata } from 'next'
import type { Dataset } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getDatasets } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Datos abiertos', path: '/datos-abiertos' })

export default async function DatasetsPage() {
  const result = await getDatasets({ pageSize: 50 }).catch(() => null)
  const datasets = (result?.data ?? []) as Dataset[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Datos abiertos' }]} />
      <PageHeader
        title="Datos abiertos"
        description="Datasets publicados en formatos abiertos y enlace a datos.gov.co."
        actions={
          <a href="https://www.datos.gov.co" target="_blank" rel="noopener noreferrer" className="font-body text-body font-semibold text-link hover:underline">
            Ir a datos.gov.co
          </a>
        }
      />
      {datasets.length === 0 ? (
        <EmptyState title="No hay datasets publicados" />
      ) : (
        <ContentGrid>
          {datasets.map((dataset) => (
            <ContentCard
              key={dataset.id}
              title={dataset.name}
              href={dataset.url}
              summary={dataset.description}
              meta={<span className="font-body text-body text-muted">{dataset.formats.join(', ')} · {dataset.license}</span>}
            />
          ))}
        </ContentGrid>
      )}
    </div>
  )
}
