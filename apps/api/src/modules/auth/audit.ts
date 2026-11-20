import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import * as schema from '../../db/schema/index.js'

export type AuditEvent = {
  actorUserId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
  ipAddress?: string | null
  userAgent?: string | null
  requestId?: string | null
}

export type AuditService = {
  record: (event: AuditEvent) => Promise<void>
}

export type CreateAuditServiceOptions = {
  db: NodePgDatabase<typeof schema>
  logger: Logger
}

export function createAuditService({ db, logger }: CreateAuditServiceOptions): AuditService {
  return {
    record: async (event) => {
      try {
        await db.insert(schema.auditLog).values({
          actorUserId: event.actorUserId ?? null,
          action: event.action,
          entityType: event.entityType,
          entityId: event.entityId ?? null,
          before: event.before ?? null,
          after: event.after ?? null,
          ipAddress: event.ipAddress ?? null,
          userAgent: event.userAgent ?? null,
          requestId: event.requestId ?? null,
        })
      } catch (error) {
        logger.error({ err: error, action: event.action }, 'audit_write_failed')
      }
    },
  }
}
