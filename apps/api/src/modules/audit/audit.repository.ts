import { and, count, desc, eq, gte, lte } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

type AuditListFilters = {
  actorUserId?: string
  action?: string
  entityType?: string
  from?: Date
  to?: Date
  offset: number
  limit: number
}

export function createAuditRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: AuditListFilters) => {
      const condition = and(
        filters.actorUserId === undefined
          ? undefined
          : eq(schema.auditLog.actorUserId, filters.actorUserId),
        filters.action === undefined ? undefined : eq(schema.auditLog.action, filters.action),
        filters.entityType === undefined
          ? undefined
          : eq(schema.auditLog.entityType, filters.entityType),
        filters.from === undefined ? undefined : gte(schema.auditLog.createdAt, filters.from),
        filters.to === undefined ? undefined : lte(schema.auditLog.createdAt, filters.to),
      )

      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.auditLog)
          .where(condition)
          .orderBy(desc(schema.auditLog.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.auditLog).where(condition),
      ])

      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.auditLog)
        .where(eq(schema.auditLog.id, id))
        .limit(1)
      return row
    },
  }
}
