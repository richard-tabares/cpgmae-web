import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eventResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { EventForm } from '@/features/admin/events/event-form'
import { EventRowActions } from '@/features/admin/events/event-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar evento — Panel administrativo CPGMAE',
}

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'events:read')) {
    return <Alert variant="error" title="No tienes permisos para ver eventos." />
  }

  const { id } = await params
  const event = await readAdminDetail(`/admin/events/${id}`, eventResponseSchema)
  if (event === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={event.title}
        description="Edita los datos del evento."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <EventRowActions event={event} canWrite={hasPermission(session, 'events:write')} />
            <Link
              href="/gestion/contenido/eventos"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {event.deletedAt === null ? (
        <EventForm event={event} />
      ) : (
        <Alert variant="warning" title="Evento retirado">
          Restaura el evento para editarlo.
        </Alert>
      )}
    </div>
  )
}
