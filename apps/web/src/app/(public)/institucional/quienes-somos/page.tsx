import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent, institutionalMetadata } from '@/features/institutional/page-content'

export const metadata = institutionalMetadata('Quiénes Somos', '/institucional/quienes-somos')

export default function QuienesSomosPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Quiénes Somos' },
        ]}
      />
      <InstitutionalPageContent slug="quienes-somos" title="Quiénes Somos" />
    </div>
  )
}
