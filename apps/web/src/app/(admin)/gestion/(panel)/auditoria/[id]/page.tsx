import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { auditEventResponseSchema } from '@cpgmae/contracts/audit'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDateTime } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Detalle de auditoría — Panel administrativo CPGMAE',
}

function formatPayload(value: Record<string, unknown> | null): string {
  if (value === null) return 'Sin datos'
  return JSON.stringify(value, null, 2)
}

export default async function AuditDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'audit:read')) {
    return <Alert variant="error" title="No tienes permisos para ver la auditoría." />
  }

  const { id } = await params
  const event = await readAdminDetail(`/admin/audit/${id}`, auditEventResponseSchema)
  if (event === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={event.action}
        description={`${event.entityType} · ${formatDateTime(event.createdAt)}`}
        actions={
          <Link
            href="/gestion/auditoria"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />

      <Alert variant="info" title="Evento de solo lectura">
        Este registro conserva los datos tal como se capturaron.
      </Alert>

      <section aria-labelledby="datos-evento" className="flex flex-col gap-3">
        <h2 id="datos-evento" className="font-heading text-h3 font-bold text-foreground">
          Datos del evento
        </h2>
        <dl className="grid gap-3 rounded-md border border-border bg-background p-4 md:grid-cols-2">
          <div>
            <dt className="font-body text-body font-semibold text-muted">Actor</dt>
            <dd className="font-body text-body text-foreground">
              {event.actorUserId ?? 'Sistema'}
            </dd>
          </div>
          <div>
            <dt className="font-body text-body font-semibold text-muted">Entidad</dt>
            <dd className="font-body text-body text-foreground">
              {event.entityType} · {event.entityId ?? 'sin ID'}
            </dd>
          </div>
          <div>
            <dt className="font-body text-body font-semibold text-muted">Dirección IP</dt>
            <dd className="font-body text-body text-foreground">{event.ipAddress ?? '—'}</dd>
          </div>
          <div>
            <dt className="font-body text-body font-semibold text-muted">Solicitud</dt>
            <dd className="font-body text-body text-foreground">{event.requestId ?? '—'}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="font-body text-body font-semibold text-muted">Agente de usuario</dt>
            <dd className="font-body text-body break-all text-foreground">
              {event.userAgent ?? '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="cambios-evento" className="flex flex-col gap-3">
        <h2 id="cambios-evento" className="font-heading text-h3 font-bold text-foreground">
          Cambios
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h3 className="font-heading text-h4 font-bold text-foreground">Antes</h3>
            <pre className="overflow-x-auto rounded-md border border-border bg-surface p-4 font-mono text-body text-foreground">
              {formatPayload(event.before)}
            </pre>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-heading text-h4 font-bold text-foreground">Después</h3>
            <pre className="overflow-x-auto rounded-md border border-border bg-surface p-4 font-mono text-body text-foreground">
              {formatPayload(event.after)}
            </pre>
          </div>
        </div>
      </section>
    </div>
  )
}
