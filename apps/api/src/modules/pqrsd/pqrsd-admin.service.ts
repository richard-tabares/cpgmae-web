import type { Logger } from 'pino'
import type {
  PqrsdAdminDetail,
  PqrsdAdminListItem,
  PqrsdAdminListQuery,
  PqrsdAdminMessage,
  PqrsdAssignInput,
  PqrsdExtensionInput,
  PqrsdAdminExportQuery,
  PqrsdAdminMessageInput,
  PqrsdReport,
  PqrsdReportQuery,
  PqrsdStatus,
  PqrsdStatusChangeInput,
  PqrsdType,
} from '@cpgmae/contracts/pqrsd'
import type { EmailJobPayload } from '../../jobs/schemas.js'
import type { RequestActor } from '../../http/request-actor.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import { addBusinessDays, businessDaysBetween } from '../../core/pqrsd/business-days.js'
import {
  effectiveDueAt,
  effectivePqrsdStatus,
  maxExtensionBusinessDays,
  PQRSD_DEADLINE_BUSINESS_DAYS,
} from '../../core/pqrsd/deadlines.js'
import { resolveMediaFile } from '../../core/files/media-storage.js'
import { hasPermission } from '../auth/authorization.js'
import type { AuditService } from '../auth/audit.js'
import type { createPqrsdRepository } from './pqrsd.repository.js'
import { assertPqrsdTransition, transitionPatch } from './pqrsd-admin.workflow.js'
import { renderPqrsdCsv } from './pqrsd-csv.js'

type PqrsdAdminRepository = Pick<
  ReturnType<typeof createPqrsdRepository>,
  | 'adminList'
  | 'adminFindById'
  | 'adminAssignees'
  | 'findUserById'
  | 'userPermissionKeys'
  | 'adminMessages'
  | 'adminHistory'
  | 'adminAssignments'
  | 'adminAttachments'
  | 'findAdminAttachment'
  | 'hasPublicResponse'
  | 'assign'
  | 'addMessage'
  | 'changeStatus'
  | 'extend'
  | 'reportTotals'
  | 'reportResponseDates'
  | 'reportOverdueCount'
  | 'upsertReport'
  | 'exportRows'
>

type AdminRow = NonNullable<Awaited<ReturnType<PqrsdAdminRepository['adminFindById']>>>
type AdminListRow = Awaited<ReturnType<PqrsdAdminRepository['adminList']>>['rows'][number]

export type PqrsdAdminActor = RequestActor & { userName: string | null }

type AdminJobQueue = {
  enqueueEmail: (payload: EmailJobPayload) => Promise<void>
}

const MAX_EXPORT_ROWS = 10_000

export function createPqrsdAdminService({
  repository,
  jobQueue,
  logger,
  audit,
  uploadDir,
  siteUrl,
  now = () => new Date(),
}: {
  repository: PqrsdAdminRepository
  jobQueue: AdminJobQueue
  logger: Logger
  audit: AuditService
  uploadDir: string
  siteUrl: string
  now?: () => Date
}) {
  function toDate(value: Date | string | null): Date | null {
    if (value === null) return null
    return value instanceof Date ? value : new Date(value)
  }

  function userRef(id: string | null, name: string | null) {
    return id === null || name === null ? null : { id, name }
  }

  function toListItem(row: AdminListRow): PqrsdAdminListItem {
    const dueAt = effectiveDueAt(row)
    return {
      id: row.id,
      radicado: row.radicado,
      type: row.type as PqrsdType,
      subject: row.subject,
      status: row.status as PqrsdStatus,
      effectiveStatus: effectivePqrsdStatus(row.status as PqrsdStatus, dueAt, now()),
      isAnonymous: row.isAnonymous,
      assignedToId: row.assignedTo,
      assignedTo: userRef(row.assignedTo, row.assigneeName),
      assignedAt: toDate(row.assignedAt)?.toISOString() ?? null,
      receivedAt: row.receivedAt.toISOString(),
      dueAt: row.dueAt.toISOString(),
      extendedDueAt: row.extendedDueAt?.toISOString() ?? null,
      effectiveDueAt: dueAt.toISOString(),
      respondedAt: row.respondedAt?.toISOString() ?? null,
      closedAt: row.closedAt?.toISOString() ?? null,
      extensionCount: row.extensionCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toMessage(row: {
    id: string
    direction: string
    visibility: string
    authorUserId: string | null
    authorName: string | null
    body: string
    createdAt: Date
  }): PqrsdAdminMessage {
    return {
      id: row.id,
      direction: row.direction === 'inbound' ? 'inbound' : 'outbound',
      visibility: row.visibility === 'internal' ? 'internal' : 'public',
      authorUserId: row.authorUserId,
      authorName: row.authorName,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
    }
  }

  async function detail(id: string): Promise<PqrsdAdminDetail> {
    const row = await repository.adminFindById(id)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')

    const [messages, history, assignments, attachments] = await Promise.all([
      repository.adminMessages(id),
      repository.adminHistory(id),
      repository.adminAssignments(id),
      repository.adminAttachments(id),
    ])
    const item = toListItem(row)

    return {
      ...item,
      requesterName: row.requesterName,
      requesterDocumentType: row.requesterDocumentType,
      requesterDocumentNumber: row.requesterDocumentNumber,
      requesterEmail: row.requesterEmail,
      requesterPhone: row.requesterPhone,
      requesterAddress: row.requesterAddress,
      responseChannel: row.responseChannel,
      body: row.body,
      extensionReason: row.extensionReason,
      messages: messages.map(toMessage),
      history: history.map((entry) => ({
        id: entry.id,
        fromStatus: entry.fromStatus as PqrsdStatus | null,
        toStatus: entry.toStatus as PqrsdStatus,
        changedBy: entry.changedBy,
        reason: entry.reason,
        changedAt: entry.createdAt.toISOString(),
      })),
      assignments: assignments.map((assignment) => ({
        id: assignment.id,
        assignedTo: {
          id: assignment.assignedToId,
          name: assignment.assignedToName,
        },
        assignedBy: userRef(assignment.assignedById, assignment.assignedByName),
        assignedAt: assignment.assignedAt.toISOString(),
        dueAt: assignment.dueAt?.toISOString() ?? null,
      })),
      attachments: attachments.map((attachment) => ({
        id: attachment.id,
        originalName: attachment.originalName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        visibility: attachment.visibility === 'internal' ? 'internal' : 'public',
        createdAt: attachment.createdAt.toISOString(),
      })),
    }
  }

  async function recordAudit(
    actor: PqrsdAdminActor,
    action: string,
    requestId: string | null,
    before: Record<string, unknown> | null,
    after: Record<string, unknown> | null,
  ): Promise<void> {
    await audit.record({
      actorUserId: actor.userId,
      action,
      entityType: 'pqrsd_request',
      entityId: requestId,
      before,
      after,
      ipAddress: actor.ipAddress,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    })
  }

  async function queueEmail(payload: EmailJobPayload, radicado: string): Promise<void> {
    try {
      await jobQueue.enqueueEmail(payload)
    } catch (error) {
      logger.warn(
        { err: error, radicado, template: payload.template },
        'pqrsd_email_enqueue_failed',
      )
    }
  }

  function statusUrl(radicado: string): string {
    return `${siteUrl}/pqrsd/${encodeURIComponent(radicado)}`
  }

  async function notifyResponse(row: AdminRow): Promise<void> {
    if (row.isAnonymous || row.requesterEmail === null) return
    await queueEmail(
      {
        to: row.requesterEmail,
        template: 'pqrsd.response',
        dedupeKey: `pqrsd.response:${row.radicado}`,
        data: {
          ...(row.requesterName === null ? {} : { requesterName: row.requesterName }),
          radicado: row.radicado,
          statusUrl: statusUrl(row.radicado),
        },
      },
      row.radicado,
    )
  }

  async function notifyExtension(row: AdminRow, dueAt: Date): Promise<void> {
    if (row.isAnonymous || row.requesterEmail === null) return
    await queueEmail(
      {
        to: row.requesterEmail,
        template: 'pqrsd.extension',
        dedupeKey: `pqrsd.extension:${row.radicado}`,
        data: {
          ...(row.requesterName === null ? {} : { requesterName: row.requesterName }),
          radicado: row.radicado,
          dueAt: dueAt.toISOString(),
          statusUrl: statusUrl(row.radicado),
        },
      },
      row.radicado,
    )
  }

  function toDateFilters<T extends { from?: string; to?: string; dueBefore?: string }>(query: T) {
    return {
      from: query.from === undefined ? undefined : new Date(query.from),
      to: query.to === undefined ? undefined : new Date(query.to),
      dueBefore: query.dueBefore === undefined ? undefined : new Date(query.dueBefore),
    }
  }

  function reportRange(query: PqrsdReportQuery): {
    from: Date
    to: Date
    period: string | null
  } {
    if (query.period !== undefined) {
      const [yearText, quarterText] = query.period.split('-Q')
      const year = Number(yearText)
      const quarter = Number(quarterText)
      const startMonth = (quarter - 1) * 3
      const from = new Date(Date.UTC(year, startMonth, 1))
      const to = new Date(Date.UTC(year, startMonth + 3, 0, 23, 59, 59, 999))
      return { from, to, period: query.period }
    }

    const current = now()
    const from =
      query.from === undefined
        ? new Date(Date.UTC(current.getUTCFullYear(), 0, 1))
        : new Date(query.from)
    const to = query.to === undefined ? current : new Date(query.to)
    if (from.getTime() > to.getTime()) {
      throw new AppError('VALIDATION_ERROR', 'El inicio del rango debe ser anterior al fin.')
    }
    return { from, to, period: null }
  }

  return {
    list: async (query: PqrsdAdminListQuery) => {
      const dates = toDateFilters(query)
      const { rows, total } = await repository.adminList({
        status: query.status,
        type: query.type,
        assignedTo: query.assignedTo,
        ...dates,
        q: query.q,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })

      return {
        items: rows.map(toListItem),
        meta: paginationMeta(query, total),
      }
    },
    getById: (id: string) => detail(id),
    assignees: () => repository.adminAssignees(),
    assign: async (id: string, input: PqrsdAssignInput, actor: PqrsdAdminActor) => {
      const row = await repository.adminFindById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')
      if (row.status === 'cerrada') {
        throw new AppError('CONFLICT', 'No se puede asignar una PQRSD cerrada.')
      }

      const assignedTo = input.assignedTo ?? input.userId
      if (assignedTo === undefined) {
        throw new AppError('VALIDATION_ERROR', 'Debes indicar un responsable.')
      }

      const user = await repository.findUserById(assignedTo)
      if (user === undefined || !user.isActive) {
        throw new AppError('CONFLICT', 'El responsable no está activo.')
      }
      const permissions = await repository.userPermissionKeys(assignedTo)
      if (!hasPermission(permissions, ['pqrsd:write'])) {
        throw new AppError('CONFLICT', 'El responsable no tiene permiso para gestionar PQRSD.')
      }

      const changeStatus = row.status === 'radicada'
      if (changeStatus) assertPqrsdTransition(row.status as PqrsdStatus, 'asignada')
      const assignedAt = now()

      await repository.assign({
        requestId: id,
        assignedTo,
        assignedBy: actor.userId,
        assignedAt,
        dueAt: effectiveDueAt(row),
        fromStatus: row.status,
        toStatus: changeStatus ? 'asignada' : row.status,
        reason: input.reason ?? 'Asignación de responsable.',
        changeStatus,
      })

      await recordAudit(actor, 'pqrsd.assigned', id, null, {
        radicado: row.radicado,
        assignedTo,
        status: changeStatus ? 'asignada' : row.status,
        assignedAt: assignedAt.toISOString(),
      })

      return detail(id)
    },
    createMessage: async (id: string, input: PqrsdAdminMessageInput, actor: PqrsdAdminActor) => {
      const row = await repository.adminFindById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')
      if (row.status === 'cerrada') {
        throw new AppError('CONFLICT', 'No se puede agregar mensajes a una PQRSD cerrada.')
      }
      if (
        input.visibility === 'public' &&
        (row.status === 'respondida' || (await repository.hasPublicResponse(id)))
      ) {
        throw new AppError('CONFLICT', 'La PQRSD ya tiene una respuesta pública registrada.')
      }

      const messageTime = now()
      let nextStatus: PqrsdStatus = row.status as PqrsdStatus
      let statusPatch: Record<string, unknown> = {}
      let fromStatus: string | null = null
      let toStatus: string | null = null
      let notify = false

      if (input.visibility === 'public' && row.status !== 'respondida') {
        assertPqrsdTransition(row.status as PqrsdStatus, 'respondida')
        nextStatus = 'respondida'
        statusPatch = transitionPatch('respondida', messageTime)
        fromStatus = row.status
        toStatus = 'respondida'
        notify = true
      }

      const message = await repository.addMessage({
        requestId: id,
        direction: 'outbound',
        visibility: input.visibility,
        authorUserId: actor.userId,
        authorName: actor.userName,
        body: input.body,
        fromStatus,
        toStatus,
        statusPatch,
        reason: input.visibility === 'public' ? 'Respuesta pública.' : 'Nota interna.',
      })

      if (message === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo registrar el mensaje.')
      }

      await recordAudit(actor, 'pqrsd.message_created', id, null, {
        radicado: row.radicado,
        messageId: message.id,
        visibility: input.visibility,
        status: nextStatus,
      })

      if (notify) await notifyResponse(row)

      return detail(id)
    },
    changeStatus: async (id: string, input: PqrsdStatusChangeInput, actor: PqrsdAdminActor) => {
      const row = await repository.adminFindById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')
      const fromStatus = row.status as PqrsdStatus
      const toStatus = input.status

      if (toStatus === 'asignada' && row.assignedTo === null) {
        throw new AppError('CONFLICT', 'Debes asignar un responsable antes de cambiar el estado.')
      }
      if (toStatus === 'respondida' && !(await repository.hasPublicResponse(id))) {
        throw new AppError('CONFLICT', 'Debes registrar una respuesta pública.')
      }
      if (toStatus === 'cerrada' && !(await repository.hasPublicResponse(id))) {
        throw new AppError('CONFLICT', 'No se puede cerrar una PQRSD sin respuesta pública.')
      }

      assertPqrsdTransition(fromStatus, toStatus)
      const changedAt = now()
      await repository.changeStatus({
        requestId: id,
        fromStatus,
        toStatus,
        changedBy: actor.userId,
        reason: input.reason ?? null,
        patch: transitionPatch(toStatus, changedAt),
      })

      await recordAudit(
        actor,
        'pqrsd.status_changed',
        id,
        { status: fromStatus },
        {
          radicado: row.radicado,
          status: toStatus,
        },
      )

      return detail(id)
    },
    extend: async (id: string, input: PqrsdExtensionInput, actor: PqrsdAdminActor) => {
      const row = await repository.adminFindById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')
      if (row.extensionCount > 0) {
        throw new AppError('CONFLICT', 'La PQRSD ya tiene una prórroga.')
      }
      if (row.status === 'respondida' || row.status === 'cerrada') {
        throw new AppError('CONFLICT', 'No se puede prorrogar una PQRSD respondida o cerrada.')
      }

      const currentDueAt = effectiveDueAt(row)
      if (currentDueAt.getTime() <= now().getTime()) {
        throw new AppError('CONFLICT', 'No se puede prorrogar una PQRSD vencida.')
      }

      const limit = maxExtensionBusinessDays(row.type as PqrsdType)
      if (input.days > limit) {
        throw new AppError(
          'VALIDATION_ERROR',
          `La prórroga no puede superar ${limit} días hábiles para este tipo de PQRSD.`,
        )
      }

      const extendedDueAt = addBusinessDays(currentDueAt, input.days)
      await repository.extend({
        requestId: id,
        status: row.status,
        extendedDueAt,
        extensionReason: input.reason,
        changedBy: actor.userId,
      })

      await recordAudit(actor, 'pqrsd.extended', id, null, {
        radicado: row.radicado,
        days: input.days,
        dueAt: extendedDueAt.toISOString(),
        status: row.status,
      })
      await notifyExtension(row, extendedDueAt)

      return detail(id)
    },
    downloadAttachment: async (id: string, attachmentId: string) => {
      const attachment = await repository.findAdminAttachment(id, attachmentId)
      if (attachment === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el adjunto.')
      }
      return {
        path: resolveMediaFile(uploadDir, attachment.storageKey),
        mimeType: attachment.mimeType,
        downloadName: attachment.originalName,
      }
    },
    report: async (query: PqrsdReportQuery): Promise<PqrsdReport> => {
      const range = reportRange(query)
      const current = now()
      const [rows, responseDates, overdue] = await Promise.all([
        repository.reportTotals(range.from, range.to),
        repository.reportResponseDates(range.from, range.to),
        repository.reportOverdueCount(range.from, range.to, current),
      ])

      const byType: Record<string, number> = Object.fromEntries(
        (Object.keys(PQRSD_DEADLINE_BUSINESS_DAYS) as PqrsdType[]).map((type) => [type, 0]),
      )
      const byStatus: Record<string, number> = Object.fromEntries(
        ['radicada', 'asignada', 'en_tramite', 'respondida', 'cerrada', 'vencida'].map((status) => [
          status,
          0,
        ]),
      )
      let total = 0
      for (const row of rows) {
        total += row.total
        byType[row.type] = (byType[row.type] ?? 0) + row.total
        byStatus[row.status] = (byStatus[row.status] ?? 0) + row.total
      }

      const durations = responseDates
        .filter((row): row is { receivedAt: Date; respondedAt: Date } => row.respondedAt !== null)
        .map((row) => businessDaysBetween(row.receivedAt, row.respondedAt))
      const averageBusinessDays =
        durations.length === 0
          ? null
          : Math.round((durations.reduce((sum, days) => sum + days, 0) / durations.length) * 100) /
            100

      const report: PqrsdReport = {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
        period: range.period,
        totals: { total, byType, byStatus, overdue },
        averageBusinessDays,
        generatedAt: current.toISOString(),
      }

      if (range.period !== null) {
        await repository.upsertReport(range.period, report.totals)
      }

      return report
    },
    exportCsv: async (query: PqrsdAdminExportQuery, actor: PqrsdAdminActor) => {
      const dates = toDateFilters(query)
      const rows = await repository.exportRows(
        {
          status: query.status,
          type: query.type,
          assignedTo: query.assignedTo,
          ...dates,
          q: query.q,
          offset: 0,
          limit: MAX_EXPORT_ROWS + 1,
        },
        MAX_EXPORT_ROWS + 1,
      )

      if (rows.length > MAX_EXPORT_ROWS) {
        throw new AppError(
          'VALIDATION_ERROR',
          'La exportación supera 10000 filas. Acota el rango de fechas.',
        )
      }

      const exportedAt = now()
      const csv = renderPqrsdCsv(
        rows.map((row) => ({
          radicado: row.radicado,
          type: row.type,
          status: effectivePqrsdStatus(row.status as PqrsdStatus, effectiveDueAt(row), exportedAt),
          subject: row.subject,
          receivedAt: row.receivedAt,
          dueAt: effectiveDueAt(row),
          respondedAt: row.respondedAt,
          closedAt: row.closedAt,
          assignee: row.assigneeName,
          channel: row.responseChannel,
          businessDays: businessDaysBetween(
            row.receivedAt,
            row.respondedAt ?? row.closedAt ?? exportedAt,
          ),
        })),
      )

      await recordAudit(actor, 'pqrsd.exported', null, null, {
        from: query.from ?? null,
        to: query.to ?? null,
        rows: rows.length,
      })

      return {
        csv,
        filename: `pqrsd-${exportedAt.toISOString().slice(0, 10)}.csv`,
      }
    },
  }
}

export type PqrsdAdminService = ReturnType<typeof createPqrsdAdminService>
