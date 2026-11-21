import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getTransparencySection } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Trámites y servicios',
  path: '/atencion-y-servicios/tramites',
})

export default async function ProceduresPage() {
  const section = await getTransparencySection('tramites').catch(() => null)

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios', href: '/atencion-y-servicios' }, { label: 'Trámites y servicios' }]} />
      <PageHeader
        title="Trámites y servicios"
        description="Trámites aplicables y enlaces a SUIT y al Portal Único del Estado."
        actions={
          <a href="https://www.gov.co" target="_blank" rel="noopener noreferrer" className="font-body text-body font-semibold text-link hover:underline">
            Consultar en GOV.CO
          </a>
        }
      />
      {section === null || section.items.length === 0 ? (
        <EmptyState title="Aún no hay trámites publicados" description="Consulta los canales de atención para más información." />
      ) : (
        <ul className="flex flex-col gap-3">
          {section.items.map((item) => (
            <li key={item.id} className="rounded-md border border-border bg-background p-4">
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={item.contentUrl} className="hover:underline focus-visible:focus-ring">{item.contentTitle}</Link>
              </h2>
              {item.contentSummary === null ? null : <p className="font-body text-body text-muted">{item.contentSummary}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
