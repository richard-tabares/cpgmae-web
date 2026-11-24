import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  pqrsdAdminAssigneeListResponseSchema,
  pqrsdAdminDetailResponseSchema,
  type PqrsdAdminMessage,
} from '@cpgmae/contracts/pqrsd'
import { Alert, Badge } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasPermission } from '@/features/admin/permissions'
import { PqrsdAssignForm } from '@/features/admin/pqrsd/pqrsd-assign-form'
import { PqrsdExtensionForm } from '@/features/admin/pqrsd/pqrsd-extension-form'
import { PqrsdMessageForms } from '@/features/admin/pqrsd/pqrsd-message-forms'
import {
  isPqrsdOverdue,
  PQRSD_STATUS_BADGE,
  PQRSD_STATUS_LABELS,
  PQRSD_TYPE_LABELS,
} from '@/features/admin/pqrsd/options'
import { PqrsdStatusForm } from '@/features/admin/pqrsd/pqrsd-status-form'
import { readAdminDetail, readAdminOrNull } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Detalle PQRSD — Panel administrativo CPGMAE',
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function messageAuthor(message: PqrsdAdminMessage): string {
  if (message.direction === 'inbound') return 'Ciudadanía'
  return message.authorName ?? 'Equipo gestor'
}

export default async function PqrsdDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'pqrsd:read')) {
    return <Alert variant="error" title="No tienes permisos para ver esta PQRSD." />
  }

  const { id } = await params
  const detail = await readAdminDetail(`/admin/pqrsd/${id}`, pqrsdAdminDetailResponseSchema)
  if (detail === null) notFound()

  const canWrite = hasPermission(session, 'pqrsd:write')
  const canAssign = hasPermission(session, 'pqrsd:assign')
  const assigneesResponse = canAssign
    ? await readAdminOrNull('/admin/pqrsd/assignees', pqrsdAdminAssigneeListResponseSchema)
    : null
  const assignees = assigneesResponse?.data ?? []
  const overdue = isPqrsdOverdue(detail.effectiveDueAt, detail.effectiveStatus)
  const publicMessages = detail.messages.filter((message) => message.visibility === 'public')
  const internalMessages = detail.messages.filter((message) => message.visibility === 'internal')
  const closed = detail.status === 'cerrada'

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={detail.radicado}
        description={detail.subject}
        eyebrow={PQRSD_TYPE_LABELS[detail.type]}
        actions={
          <Link
            href="/gestion/pqrsd"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver a la bandeja
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={PQRSD_STATUS_BADGE[detail.effectiveStatus]}>
          {PQRSD_STATUS_LABELS[detail.effectiveStatus]}
        </Badge>
        {detail.effectiveStatus !== detail.status ? (
          <Badge variant="neutral">Registrada como {PQRSD_STATUS_LABELS[detail.status]}</Badge>
        ) : null}
        {detail.extensionCount > 0 ? <Badge variant="info">Prorrogada</Badge> : null}
        {detail.isAnonymous ? <Badge variant="neutral">Anónima</Badge> : null}
      </div>

      {overdue ? (
        <Alert variant="warning" title="PQRSD vencida">
          El plazo venció el {formatDate(detail.effectiveDueAt)}. Puedes responder o cerrar la
          solicitud según el flujo permitido.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(20rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="datos-pqrsd" className="flex flex-col gap-3">
            <h2 id="datos-pqrsd" className="font-heading text-h3 font-bold text-foreground">
              Datos de la solicitud
            </h2>
            <dl className="grid gap-3 rounded-md border border-border bg-background p-4 md:grid-cols-2">
              <div>
                <dt className="font-body text-body font-semibold text-muted">Radicado</dt>
                <dd className="font-body text-body text-foreground">{detail.radicado}</dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Tipo</dt>
                <dd className="font-body text-body text-foreground">
                  {PQRSD_TYPE_LABELS[detail.type]}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Recibida</dt>
                <dd className="font-body text-body text-foreground">
                  {formatDateTime(detail.receivedAt)}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Vence</dt>
                <dd
                  className={
                    overdue
                      ? 'font-body text-body font-semibold text-error'
                      : 'font-body text-body text-foreground'
                  }
                >
                  {formatDateTime(detail.effectiveDueAt)}
                </dd>
              </div>
              {detail.extendedDueAt === null ? null : (
                <div>
                  <dt className="font-body text-body font-semibold text-muted">
                    Vencimiento original
                  </dt>
                  <dd className="font-body text-body text-foreground">
                    {formatDateTime(detail.dueAt)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="font-body text-body font-semibold text-muted">Respondida</dt>
                <dd className="font-body text-body text-foreground">
                  {detail.respondedAt === null ? 'Pendiente' : formatDateTime(detail.respondedAt)}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Cerrada</dt>
                <dd className="font-body text-body text-foreground">
                  {detail.closedAt === null ? 'No' : formatDateTime(detail.closedAt)}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Canal de respuesta</dt>
                <dd className="font-body text-body text-foreground">
                  {detail.responseChannel ?? 'No indicado'}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="solicitante" className="flex flex-col gap-3">
            <h2 id="solicitante" className="font-heading text-h3 font-bold text-foreground">
              Solicitante
            </h2>
            {detail.isAnonymous ? (
              <Alert variant="info" title="Radicación anónima">
                La persona pidió no registrar datos personales.
              </Alert>
            ) : (
              <dl className="grid gap-3 rounded-md border border-border bg-background p-4 md:grid-cols-2">
                <div>
                  <dt className="font-body text-body font-semibold text-muted">Nombre</dt>
                  <dd className="font-body text-body text-foreground">
                    {detail.requesterName ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="font-body text-body font-semibold text-muted">Correo</dt>
                  <dd className="font-body text-body break-all text-foreground">
                    {detail.requesterEmail ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="font-body text-body font-semibold text-muted">Documento</dt>
                  <dd className="font-body text-body text-foreground">
                    {detail.requesterDocumentType === null
                      ? '—'
                      : `${detail.requesterDocumentType} ${detail.requesterDocumentNumber ?? ''}`}
                  </dd>
                </div>
                <div>
                  <dt className="font-body text-body font-semibold text-muted">Teléfono</dt>
                  <dd className="font-body text-body text-foreground">
                    {detail.requesterPhone ?? '—'}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="font-body text-body font-semibold text-muted">Dirección</dt>
                  <dd className="font-body text-body text-foreground">
                    {detail.requesterAddress ?? '—'}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          <section aria-labelledby="relato" className="flex flex-col gap-3">
            <h2 id="relato" className="font-heading text-h3 font-bold text-foreground">
              Relato
            </h2>
            <div className="rounded-md border border-border bg-background p-4">
              <p className="whitespace-pre-wrap font-body text-body text-foreground">
                {detail.body}
              </p>
            </div>
          </section>

          <section aria-labelledby="adjuntos" className="flex flex-col gap-3">
            <h2 id="adjuntos" className="font-heading text-h3 font-bold text-foreground">
              Adjuntos
            </h2>
            {detail.attachments.length === 0 ? (
              <p className="font-body text-body text-muted">Sin adjuntos.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-md border border-border bg-background">
                {detail.attachments.map((attachment) => (
                  <li
                    key={attachment.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="break-all font-body text-body font-semibold text-foreground">
                        {attachment.originalName}
                      </span>
                      <span className="font-body text-body text-muted">
                        {formatBytes(attachment.sizeBytes)} ·{' '}
                        {attachment.visibility === 'internal' ? 'Interno' : 'Público'}
                      </span>
                    </div>
                    <a
                      href={`/api/v1/admin/pqrsd/${detail.id}/attachments/${attachment.id}`}
                      className="inline-flex min-h-11 items-center rounded-md border border-border-control px-3 py-2 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
                    >
                      Descargar
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className="font-body text-body text-muted">
              La descarga requiere sesión y permisos de PQRSD.
            </p>
          </section>

          <section aria-labelledby="conversacion" className="flex flex-col gap-3">
            <h2 id="conversacion" className="font-heading text-h3 font-bold text-foreground">
              Mensajes públicos
            </h2>
            {publicMessages.length === 0 ? (
              <p className="font-body text-body text-muted">Sin mensajes públicos.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {publicMessages.map((message) => (
                  <li
                    key={message.id}
                    className="rounded-md border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-body text-body font-semibold text-foreground">
                        {messageAuthor(message)}
                      </span>
                      <span className="font-body text-body text-muted">
                        {formatDateTime(message.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap font-body text-body text-foreground">
                      {message.body}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {internalMessages.length === 0 ? null : (
            <section aria-labelledby="notas-internas" className="flex flex-col gap-3">
              <h2 id="notas-internas" className="font-heading text-h3 font-bold text-foreground">
                Notas internas
              </h2>
              <Alert variant="warning" title="Solo para el equipo gestor">
                Estas notas no se publican en el portal.
              </Alert>
              <ol className="flex flex-col gap-3">
                {internalMessages.map((message) => (
                  <li key={message.id} className="rounded-md border border-border bg-surface p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-body text-body font-semibold text-foreground">
                        {messageAuthor(message)}
                      </span>
                      <span className="font-body text-body text-muted">
                        {formatDateTime(message.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap font-body text-body text-foreground">
                      {message.body}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="historial" className="flex flex-col gap-3">
            <h2 id="historial" className="font-heading text-h3 font-bold text-foreground">
              Historial de estados
            </h2>
            <ol className="flex flex-col gap-3">
              {detail.history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 rounded-md border border-border bg-background p-4"
                >
                  <span className="font-body text-body font-semibold text-foreground">
                    {entry.fromStatus === null
                      ? PQRSD_STATUS_LABELS[entry.toStatus]
                      : `${PQRSD_STATUS_LABELS[entry.fromStatus]} → ${PQRSD_STATUS_LABELS[entry.toStatus]}`}
                  </span>
                  <span className="font-body text-body text-muted">
                    {formatDateTime(entry.changedAt)}
                  </span>
                  {entry.reason === null ? null : (
                    <span className="font-body text-body text-foreground">{entry.reason}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="asignaciones" className="flex flex-col gap-3">
            <h2 id="asignaciones" className="font-heading text-h3 font-bold text-foreground">
              Asignaciones
            </h2>
            {detail.assignments.length === 0 ? (
              <p className="font-body text-body text-muted">Sin asignaciones.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-md border border-border bg-background">
                {detail.assignments.map((assignment) => (
                  <li key={assignment.id} className="flex flex-col gap-1 p-4">
                    <span className="font-body text-body font-semibold text-foreground">
                      {assignment.assignedTo.name}
                    </span>
                    <span className="font-body text-body text-muted">
                      {formatDateTime(assignment.assignedAt)}
                      {assignment.assignedBy === null
                        ? ''
                        : ` · Asignó ${assignment.assignedBy.name}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside aria-labelledby="gestion-pqrsd" className="flex flex-col gap-4">
          <h2 id="gestion-pqrsd" className="font-heading text-h3 font-bold text-foreground">
            Gestión
          </h2>
          {canWrite ? null : (
            <Alert variant="info" title="Solo lectura">
              No tienes permiso para asignar, responder o cambiar el estado de esta PQRSD.
            </Alert>
          )}
          {canWrite && closed ? (
            <Alert variant="info" title="PQRSD cerrada">
              La solicitud no admite nuevas respuestas, notas ni cambios de estado.
            </Alert>
          ) : null}
          {canWrite && !closed ? (
            <>
              <PqrsdAssignForm detail={detail} assignees={assignees} canAssign={canAssign} />
              <PqrsdStatusForm detail={detail} canWrite={canWrite} />
              <PqrsdExtensionForm detail={detail} canWrite={canWrite} />
              <PqrsdMessageForms detail={detail} canWrite={canWrite} />
            </>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
