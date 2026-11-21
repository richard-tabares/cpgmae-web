import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Mecanismos de participación',
  path: '/participa/mecanismos',
})

export default function MechanismsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Participa', href: '/participa' }, { label: 'Mecanismos de participación' }]} />
      <InstitutionalPageContent slug="mecanismos-de-participacion" title="Mecanismos de participación" />
    </div>
  )
}
