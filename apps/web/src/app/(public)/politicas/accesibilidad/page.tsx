import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent } from '@/features/institutional/page-content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Accesibilidad', path: '/politicas/accesibilidad' })

export default function AccessibilityPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Políticas' }, { label: 'Accesibilidad' }]} />
      <InstitutionalPageContent slug="accesibilidad" title="Accesibilidad" />
    </div>
  )
}
