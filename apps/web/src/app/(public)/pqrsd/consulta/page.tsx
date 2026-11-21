import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { PqrsdLookupForm } from '@/features/pqrsd/pqrsd-lookup'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Seguimiento PQRSD',
  path: '/pqrsd/consulta',
})

export default function PqrsdLookupPage() {
  return (
    <div className="mx-auto flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios', href: '/atencion-y-servicios' }, { label: 'Seguimiento PQRSD' }]} />
      <PageHeader
        title="Seguimiento PQRSD"
        description="Consulta el estado de tu solicitud con el número de radicado y el código de consulta."
      />
      <PqrsdLookupForm />
    </div>
  )
}
