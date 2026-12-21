import type { Metadata } from 'next'
import type { TransparencyLandingSection } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { TransparencyAccordion } from '@/features/transparency/transparency-accordion'
import { TransparencySearch } from '@/features/transparency/transparency-search'
import { getTransparency } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Transparencia y acceso a la información pública',
  path: '/transparencia',
})

export default async function TransparencyPage() {
  let sections: TransparencyLandingSection[] = []
  try {
    sections = await getTransparency()
  } catch {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Transparencia' }]} />
        <PageHeader title="Transparencia y acceso a la información pública" />
        <div className="max-w-2xl">
          <TransparencySearch variant="bar" />
        </div>
        <EmptyState
          title="No fue posible cargar la información"
          description="Reintenta en unos minutos."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Transparencia' }]} />
      <PageHeader
        title="Transparencia y acceso a la información pública"
        description="Información obligatoria de la entidad organizada en las diez secciones de la Resolución 1519 de 2020."
      />
      <div className="max-w-2xl">
        <TransparencySearch variant="bar" />
      </div>
      <TransparencyAccordion sections={sections} />
    </div>
  )
}
