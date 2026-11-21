import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent, institutionalMetadata } from '@/features/institutional/page-content'

export const metadata = institutionalMetadata('Misión y Visión', '/institucional/mision-vision')

export default function MisionVisionPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Misión y Visión' },
        ]}
      />
      <InstitutionalPageContent slug="mision-vision" title="Misión y Visión" />
    </div>
  )
}
