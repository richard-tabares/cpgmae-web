import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Privacidad y tratamiento de datos', path: '/politicas/privacidad' })

export default function PrivacyPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Políticas' }, { label: 'Privacidad y tratamiento de datos' }]} />
      <InstitutionalPageContent slug="politica-de-privacidad" title="Privacidad y tratamiento de datos" />
    </div>
  )
}
