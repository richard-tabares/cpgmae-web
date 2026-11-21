import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Portafolio de servicios',
  path: '/atencion-y-servicios/portafolio',
})

export default function PortfolioPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios', href: '/atencion-y-servicios' }, { label: 'Portafolio de servicios' }]} />
      <InstitutionalPageContent slug="portafolio-de-servicios" title="Portafolio de servicios" />
    </div>
  )
}
