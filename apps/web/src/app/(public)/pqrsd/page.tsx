import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { PqrsdForm } from '@/features/pqrsd/pqrsd-form'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Radicar PQRSD',
  path: '/pqrsd',
})

export default function PqrsdPage() {
  return (
    <div className="mx-auto flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios', href: '/atencion-y-servicios' }, { label: 'PQRSD' }]} />
      <PageHeader
        title="Radicar PQRSD"
        description="Presenta una petición, queja, reclamo, solicitud de información, denuncia o sugerencia."
      />
      <PqrsdForm />
    </div>
  )
}
