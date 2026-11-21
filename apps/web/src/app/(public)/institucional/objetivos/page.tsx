import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent, institutionalMetadata } from '@/features/institutional/page-content'

export const metadata = institutionalMetadata('Objetivos específicos', '/institucional/objetivos')

export default function ObjetivosPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Objetivos específicos' },
        ]}
      />
      <InstitutionalPageContent slug="objetivos" title="Objetivos específicos" />
    </div>
  )
}
