import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { InstitutionalPageContent, institutionalMetadata } from '@/features/institutional/page-content'

export const metadata = institutionalMetadata('MIPG', '/institucional/mipg')

export default function MipgPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'MIPG' },
        ]}
      />
      <InstitutionalPageContent slug="mipg" title="MIPG" />
    </div>
  )
}
