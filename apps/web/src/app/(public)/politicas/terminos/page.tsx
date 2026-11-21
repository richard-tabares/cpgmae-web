import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Términos y condiciones', path: '/politicas/terminos' })

export default function TermsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Políticas' }, { label: 'Términos y condiciones' }]} />
      <InstitutionalPageContent slug="terminos-y-condiciones" title="Términos y condiciones" />
    </div>
  )
}
