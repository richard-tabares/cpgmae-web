import type { AuditListQuery } from '@cpgmae/contracts/audit'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createAuditRepository } from './audit.repository.js'

export function createAuditViewerService({
  repository,
}: {
  repository: ReturnType<typeof createAuditRepository>
}) {
  return {
    list: async (query: AuditListQuery) => {
      const { rows, total } = await repository.list({
        actorUserId: query.actorUserId,
        action: query.action,
        entityType: query.entityType,
        from: query.from === undefined ? undefined : new Date(query.from),
        to: query.to === undefined ? undefined : new Date(query.to),
        offset: paginationOffset(query),
        limit: query.pageSize,
      })

      return {
        items: rows.map(toAuditEvent),
        meta: paginationMeta(query, total),
      }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      return toAuditEvent(row)
    },
  }
}

function toAuditEvent(row: {
  id: string
  actorUserId: string | null
  action: string
  entityType: string
  entityId: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  ipAddress: string | null
  userAgent: string | null
  requestId: string | null
  createdAt: Date
}) {
  return {
    id: row.id,
    actorUserId: row.actorUserId,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    before: row.before,
    after: row.after,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    requestId: row.requestId,
    createdAt: row.createdAt.toISOString(),
  }
}

export type AuditViewerService = ReturnType<typeof createAuditViewerService>
