import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Derechos de autor', path: '/politicas/derechos-de-autor' })

export default function CopyrightPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Políticas' }, { label: 'Derechos de autor' }]} />
      <InstitutionalPageContent slug="derechos-de-autor" title="Derechos de autor" />
    </div>
  )
}
