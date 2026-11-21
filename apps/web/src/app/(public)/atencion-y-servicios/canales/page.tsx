import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getPublicSettings, readStringSetting } from '@/features/layout/api'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Canales de atención',
  path: '/atencion-y-servicios/canales',
})

export default async function ChannelsPage() {
  const settings = await getPublicSettings()
  const email = readStringSetting(settings, 'site.contact.email')
  const phone = readStringSetting(settings, 'site.contact.phone')
  const phoneSecondary = readStringSetting(settings, 'site.contact.phoneSecondary')
  const address = readStringSetting(settings, 'site.contact.address')
  const schedule = readStringSetting(settings, 'site.contact.schedule')
  const judicialEmail = readStringSetting(settings, 'site.contact.judicialEmail')

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Atención y Servicios', href: '/atencion-y-servicios' },
          { label: 'Canales de atención' },
        ]}
      />
      <PageHeader
        title="Canales de atención"
        description="Comunícate con la Corporación por los canales oficiales."
      />
      <dl className="grid gap-3 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        {address === undefined ? null : (
          <div>
            <dt className="font-semibold">Dirección</dt>
            <dd className="text-muted">{address}</dd>
          </div>
        )}
        {phone === undefined ? null : (
          <div>
            <dt className="font-semibold">Teléfono</dt>
            <dd className="text-muted">{phone}</dd>
          </div>
        )}
        {phoneSecondary === undefined ? null : (
          <div>
            <dt className="font-semibold">Otro teléfono</dt>
            <dd className="text-muted">{phoneSecondary}</dd>
          </div>
        )}
        {email === undefined ? null : (
          <div>
            <dt className="font-semibold">Correo de contacto</dt>
            <dd className="text-muted">{email}</dd>
          </div>
        )}
        {judicialEmail === undefined ? null : (
          <div>
            <dt className="font-semibold">Notificaciones judiciales</dt>
            <dd className="text-muted">{judicialEmail}</dd>
          </div>
        )}
        {schedule === undefined ? null : (
          <div>
            <dt className="font-semibold">Horario</dt>
            <dd className="text-muted">{schedule}</dd>
          </div>
        )}
      </dl>
      <p className="font-body text-body text-muted">También puedes radicar una PQRSD en línea.</p>
    </div>
  )
}
