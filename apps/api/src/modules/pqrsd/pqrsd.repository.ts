import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { getTableColumns } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { alias } from 'drizzle-orm/pg-core'
import * as schema from '../../db/schema/index.js'
import { formatRadicado } from '../../core/pqrsd/radicado.js'
import { withTransaction } from '../../db/transaction.js'
import { reconcilePqrsdSequence } from './pqrsd-sequence.js'

type StoredAttachment = {
  storageKey: string
  originalName: string
  mimeType: string
  extension: string
  sizeBytes: number
  checksumSha256: string
  kind: 'image' | 'document'
}

export type CreatePqrsdSubmission = {
  consultCode: string
  sequenceYear: number
  type: string
  isAnonymous: boolean
  requesterName: string | null
  requesterDocumentType: string | null
  requesterDocumentNumber: string | null
  requesterEmail: string | null
  requesterPhone: string | null
  requesterAddress: string | null
  responseChannel: string | null
  subject: string
  body: string
  receivedAt: Date
  dueAt: Date
  attachments: StoredAttachment[]
}

export function createPqrsdRepository(db: NodePgDatabase<typeof schema>) {
  return {
    createSubmission: async (input: CreatePqrsdSubmission) => {
      return withTransaction(db, async (tx) => {
        await reconcilePqrsdSequence(tx, input.sequenceYear, 0)

        const [sequence] = await tx
          .insert(schema.pqrsdSequences)
          .values({ year: input.sequenceYear, lastValue: 1 })
          .onConflictDoUpdate({
            target: schema.pqrsdSequences.year,
            set: {
              lastValue: sql`${schema.pqrsdSequences.lastValue} + 1`,
              updatedAt: new Date(),
            },
          })
          .returning({ lastValue: schema.pqrsdSequences.lastValue })

        if (sequence === undefined) throw new Error('No se pudo generar la secuencia PQRSD.')

        const radicado = formatRadicado(input.sequenceYear, sequence.lastValue)

        const [request] = await tx
          .insert(schema.pqrsdRequests)
          .values({
            radicado,
            consultCode: input.consultCode,
            type: input.type,
            isAnonymous: input.isAnonymous,
            requesterName: input.requesterName,
            requesterDocumentType: input.requesterDocumentType,
            requesterDocumentNumber: input.requesterDocumentNumber,
            requesterEmail: input.requesterEmail,
            requesterPhone: input.requesterPhone,
            requesterAddress: input.requesterAddress,
            responseChannel: input.responseChannel,
            subject: input.subject,
            body: input.body,
            status: 'radicada',
            receivedAt: input.receivedAt,
            dueAt: input.dueAt,
          })
          .returning({ id: schema.pqrsdRequests.id })

        if (request === undefined) throw new Error('No se pudo crear la PQRSD.')

        await tx.insert(schema.pqrsdMessages).values({
          requestId: request.id,
          direction: 'inbound',
          visibility: 'public',
          body: input.body,
        })

        await tx.insert(schema.pqrsdStatusHistory).values({
          requestId: request.id,
          fromStatus: null,
          toStatus: 'radicada',
        })

        if (input.attachments.length > 0) {
          const mediaRows = await tx
            .insert(schema.media)
            .values(
              input.attachments.map((attachment) => ({
                storageKey: attachment.storageKey,
                originalName: attachment.originalName,
                mimeType: attachment.mimeType,
                extension: attachment.extension,
                sizeBytes: attachment.sizeBytes,
                checksumSha256: attachment.checksumSha256,
                kind: attachment.kind,
                visibility: 'private' as const,
              })),
            )
            .returning({ id: schema.media.id })

          await tx.insert(schema.pqrsdAttachments).values(
            mediaRows.map((media) => ({
              requestId: request.id,
              mediaId: media.id,
              visibility: 'public' as const,
            })),
          )
        }

        return {
          id: request.id,
          radicado,
          consultCode: input.consultCode,
          dueAt: input.dueAt,
        }
      })
    },
    findByRadicado: async (radicado: string) => {
      const [row] = await db
        .select()
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.radicado, radicado))
        .limit(1)
      return row
    },
    publicMessages: async (requestId: string) => {
      return db
        .select({
          id: schema.pqrsdMessages.id,
          direction: schema.pqrsdMessages.direction,
          body: schema.pqrsdMessages.body,
          createdAt: schema.pqrsdMessages.createdAt,
        })
        .from(schema.pqrsdMessages)
        .where(
          and(
            eq(schema.pqrsdMessages.requestId, requestId),
            eq(schema.pqrsdMessages.visibility, 'public'),
          ),
        )
        .orderBy(asc(schema.pqrsdMessages.createdAt))
    },
    publicHistory: async (requestId: string) => {
      return db
        .select({
          fromStatus: schema.pqrsdStatusHistory.fromStatus,
          toStatus: schema.pqrsdStatusHistory.toStatus,
          changedAt: schema.pqrsdStatusHistory.createdAt,
        })
        .from(schema.pqrsdStatusHistory)
        .where(eq(schema.pqrsdStatusHistory.requestId, requestId))
        .orderBy(asc(schema.pqrsdStatusHistory.createdAt))
    },
    publicAttachments: async (requestId: string) => {
      return db
        .select({
          id: schema.pqrsdAttachments.id,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
          sizeBytes: schema.media.sizeBytes,
          createdAt: schema.pqrsdAttachments.createdAt,
          storageKey: schema.media.storageKey,
        })
        .from(schema.pqrsdAttachments)
        .innerJoin(schema.media, eq(schema.media.id, schema.pqrsdAttachments.mediaId))
        .where(
          and(
            eq(schema.pqrsdAttachments.requestId, requestId),
            eq(schema.pqrsdAttachments.visibility, 'public'),
            isNull(schema.media.deletedAt),
          ),
        )
        .orderBy(asc(schema.pqrsdAttachments.createdAt))
    },
    findPublicAttachment: async (requestId: string, attachmentId: string) => {
      const [row] = await db
        .select({
          id: schema.pqrsdAttachments.id,
          storageKey: schema.media.storageKey,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
        })
        .from(schema.pqrsdAttachments)
        .innerJoin(schema.media, eq(schema.media.id, schema.pqrsdAttachments.mediaId))
        .where(
          and(
            eq(schema.pqrsdAttachments.id, attachmentId),
            eq(schema.pqrsdAttachments.requestId, requestId),
            eq(schema.pqrsdAttachments.visibility, 'public'),
            isNull(schema.media.deletedAt),
          ),
        )
        .limit(1)
      return row
    },

    adminList: async (filters: AdminFilters) => {
      const condition = adminCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select({
            ...getTableColumns(schema.pqrsdRequests),
            assigneeName: schema.users.name,
            assignedAt: sql<Date | null>`(
              select max(${schema.pqrsdAssignments.assignedAt})
              from ${schema.pqrsdAssignments}
              where ${schema.pqrsdAssignments.requestId} = ${schema.pqrsdRequests.id}
            )`,
          })
          .from(schema.pqrsdRequests)
          .leftJoin(schema.users, eq(schema.users.id, schema.pqrsdRequests.assignedTo))
          .where(condition)
          .orderBy(asc(effectiveDueExpression()), asc(schema.pqrsdRequests.receivedAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.pqrsdRequests).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    adminFindById: async (id: string) => {
      const [row] = await db
        .select({
          ...getTableColumns(schema.pqrsdRequests),
          assigneeName: schema.users.name,
          assignedAt: sql<Date | null>`(
            select max(${schema.pqrsdAssignments.assignedAt})
            from ${schema.pqrsdAssignments}
            where ${schema.pqrsdAssignments.requestId} = ${schema.pqrsdRequests.id}
          )`,
        })
        .from(schema.pqrsdRequests)
        .leftJoin(schema.users, eq(schema.users.id, schema.pqrsdRequests.assignedTo))
        .where(eq(schema.pqrsdRequests.id, id))
        .limit(1)
      return row
    },
    adminAssignees: async () => {
      return db
        .selectDistinct({
          id: schema.users.id,
          name: schema.users.name,
          email: schema.users.email,
        })
        .from(schema.users)
        .innerJoin(schema.userRoles, eq(schema.userRoles.userId, schema.users.id))
        .innerJoin(
          schema.rolePermissions,
          eq(schema.userRoles.roleId, schema.rolePermissions.roleId),
        )
        .innerJoin(
          schema.permissions,
          eq(schema.rolePermissions.permissionId, schema.permissions.id),
        )
        .where(
          and(
            eq(schema.users.isActive, true),
            inArray(schema.permissions.key, ['pqrsd:write', 'system:all']),
          ),
        )
        .orderBy(asc(schema.users.name))
    },
    findUserById: async (id: string) => {
      const [row] = await db
        .select({
          id: schema.users.id,
          name: schema.users.name,
          email: schema.users.email,
          isActive: schema.users.isActive,
        })
        .from(schema.users)
        .where(eq(schema.users.id, id))
        .limit(1)
      return row
    },
    userPermissionKeys: async (userId: string) => {
      const rows = await db
        .selectDistinct({ key: schema.permissions.key })
        .from(schema.userRoles)
        .innerJoin(
          schema.rolePermissions,
          eq(schema.userRoles.roleId, schema.rolePermissions.roleId),
        )
        .innerJoin(
          schema.permissions,
          eq(schema.rolePermissions.permissionId, schema.permissions.id),
        )
        .where(eq(schema.userRoles.userId, userId))
      return rows.map((row) => row.key)
    },
    adminMessages: async (requestId: string) => {
      return db
        .select({
          id: schema.pqrsdMessages.id,
          direction: schema.pqrsdMessages.direction,
          visibility: schema.pqrsdMessages.visibility,
          authorUserId: schema.pqrsdMessages.authorUserId,
          authorName: schema.pqrsdMessages.authorName,
          body: schema.pqrsdMessages.body,
          createdAt: schema.pqrsdMessages.createdAt,
        })
        .from(schema.pqrsdMessages)
        .where(eq(schema.pqrsdMessages.requestId, requestId))
        .orderBy(asc(schema.pqrsdMessages.createdAt))
    },
    adminHistory: async (requestId: string) => {
      return db
        .select()
        .from(schema.pqrsdStatusHistory)
        .where(eq(schema.pqrsdStatusHistory.requestId, requestId))
        .orderBy(asc(schema.pqrsdStatusHistory.createdAt))
    },
    adminAssignments: async (requestId: string) => {
      const assignee = alias(schema.users, 'assignment_assignee')
      const assigner = alias(schema.users, 'assignment_assigner')
      return db
        .select({
          id: schema.pqrsdAssignments.id,
          assignedToId: schema.pqrsdAssignments.assignedTo,
          assignedToName: assignee.name,
          assignedById: schema.pqrsdAssignments.assignedBy,
          assignedByName: assigner.name,
          assignedAt: schema.pqrsdAssignments.assignedAt,
          dueAt: schema.pqrsdAssignments.dueAt,
        })
        .from(schema.pqrsdAssignments)
        .innerJoin(assignee, eq(assignee.id, schema.pqrsdAssignments.assignedTo))
        .leftJoin(assigner, eq(assigner.id, schema.pqrsdAssignments.assignedBy))
        .where(eq(schema.pqrsdAssignments.requestId, requestId))
        .orderBy(asc(schema.pqrsdAssignments.assignedAt))
    },
    adminAttachments: async (requestId: string) => {
      return db
        .select({
          id: schema.pqrsdAttachments.id,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
          sizeBytes: schema.media.sizeBytes,
          visibility: schema.pqrsdAttachments.visibility,
          createdAt: schema.pqrsdAttachments.createdAt,
        })
        .from(schema.pqrsdAttachments)
        .innerJoin(schema.media, eq(schema.media.id, schema.pqrsdAttachments.mediaId))
        .where(
          and(eq(schema.pqrsdAttachments.requestId, requestId), isNull(schema.media.deletedAt)),
        )
        .orderBy(asc(schema.pqrsdAttachments.createdAt))
    },
    findAdminAttachment: async (requestId: string, attachmentId: string) => {
      const [row] = await db
        .select({
          id: schema.pqrsdAttachments.id,
          storageKey: schema.media.storageKey,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
        })
        .from(schema.pqrsdAttachments)
        .innerJoin(schema.media, eq(schema.media.id, schema.pqrsdAttachments.mediaId))
        .where(
          and(
            eq(schema.pqrsdAttachments.id, attachmentId),
            eq(schema.pqrsdAttachments.requestId, requestId),
            isNull(schema.media.deletedAt),
          ),
        )
        .limit(1)
      return row
    },
    hasPublicResponse: async (requestId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.pqrsdMessages)
        .where(
          and(
            eq(schema.pqrsdMessages.requestId, requestId),
            eq(schema.pqrsdMessages.direction, 'outbound'),
            eq(schema.pqrsdMessages.visibility, 'public'),
          ),
        )
      return (row?.total ?? 0) > 0
    },
    assign: async (input: {
      requestId: string
      assignedTo: string
      assignedBy: string
      assignedAt: Date
      dueAt: Date | null
      fromStatus: string
      toStatus: string
      reason: string | null
      changeStatus: boolean
    }) => {
      return withTransaction(db, async (tx) => {
        await tx
          .update(schema.pqrsdRequests)
          .set({
            assignedTo: input.assignedTo,
            ...(input.changeStatus ? { status: input.toStatus } : {}),
            updatedAt: new Date(),
          })
          .where(eq(schema.pqrsdRequests.id, input.requestId))

        const [assignment] = await tx
          .insert(schema.pqrsdAssignments)
          .values({
            requestId: input.requestId,
            assignedTo: input.assignedTo,
            assignedBy: input.assignedBy,
            assignedAt: input.assignedAt,
            dueAt: input.dueAt,
          })
          .returning({ id: schema.pqrsdAssignments.id })

        if (input.changeStatus) {
          await tx.insert(schema.pqrsdStatusHistory).values({
            requestId: input.requestId,
            fromStatus: input.fromStatus,
            toStatus: input.toStatus,
            changedBy: input.assignedBy,
            reason: input.reason,
          })
        }

        return assignment
      })
    },
    addMessage: async (input: {
      requestId: string
      direction: 'inbound' | 'outbound'
      visibility: 'public' | 'internal'
      authorUserId: string | null
      authorName: string | null
      body: string
      fromStatus: string | null
      toStatus: string | null
      statusPatch: Record<string, unknown>
      reason: string | null
    }) => {
      return withTransaction(db, async (tx) => {
        const [message] = await tx
          .insert(schema.pqrsdMessages)
          .values({
            requestId: input.requestId,
            direction: input.direction,
            visibility: input.visibility,
            authorUserId: input.authorUserId,
            authorName: input.authorName,
            body: input.body,
          })
          .returning()

        if (Object.keys(input.statusPatch).length > 0) {
          await tx
            .update(schema.pqrsdRequests)
            .set({ ...input.statusPatch, updatedAt: new Date() })
            .where(eq(schema.pqrsdRequests.id, input.requestId))
        }

        if (input.fromStatus !== null && input.toStatus !== null) {
          await tx.insert(schema.pqrsdStatusHistory).values({
            requestId: input.requestId,
            fromStatus: input.fromStatus,
            toStatus: input.toStatus,
            changedBy: input.authorUserId,
            reason: input.reason,
          })
        }

        return message
      })
    },
    changeStatus: async (input: {
      requestId: string
      fromStatus: string
      toStatus: string
      changedBy: string
      reason: string | null
      patch: Record<string, unknown>
    }) => {
      return withTransaction(db, async (tx) => {
        await tx
          .update(schema.pqrsdRequests)
          .set({ ...input.patch, updatedAt: new Date() })
          .where(eq(schema.pqrsdRequests.id, input.requestId))

        await tx.insert(schema.pqrsdStatusHistory).values({
          requestId: input.requestId,
          fromStatus: input.fromStatus,
          toStatus: input.toStatus,
          changedBy: input.changedBy,
          reason: input.reason,
        })
      })
    },
    extend: async (input: {
      requestId: string
      status: string
      extendedDueAt: Date
      extensionReason: string
      changedBy: string
    }) => {
      return withTransaction(db, async (tx) => {
        await tx
          .update(schema.pqrsdRequests)
          .set({
            extendedDueAt: input.extendedDueAt,
            extensionReason: input.extensionReason,
            extensionCount: 1,
            updatedAt: new Date(),
          })
          .where(eq(schema.pqrsdRequests.id, input.requestId))

        await tx.insert(schema.pqrsdStatusHistory).values({
          requestId: input.requestId,
          fromStatus: input.status,
          toStatus: input.status,
          changedBy: input.changedBy,
          reason: `Prórroga: ${input.extensionReason}`,
        })
      })
    },
    reportTotals: async (from: Date, to: Date) => {
      return db
        .select({
          type: schema.pqrsdRequests.type,
          status: schema.pqrsdRequests.status,
          total: count(),
        })
        .from(schema.pqrsdRequests)
        .where(
          and(gte(schema.pqrsdRequests.receivedAt, from), lte(schema.pqrsdRequests.receivedAt, to)),
        )
        .groupBy(schema.pqrsdRequests.type, schema.pqrsdRequests.status)
    },
    reportResponseDates: async (from: Date, to: Date) => {
      return db
        .select({
          receivedAt: schema.pqrsdRequests.receivedAt,
          respondedAt: schema.pqrsdRequests.respondedAt,
        })
        .from(schema.pqrsdRequests)
        .where(
          and(
            gte(schema.pqrsdRequests.receivedAt, from),
            lte(schema.pqrsdRequests.receivedAt, to),
            sql`${schema.pqrsdRequests.respondedAt} is not null`,
          ),
        )
    },
    reportOverdueCount: async (from: Date, to: Date, now: Date) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.pqrsdRequests)
        .where(
          and(
            gte(schema.pqrsdRequests.receivedAt, from),
            lte(schema.pqrsdRequests.receivedAt, to),
            or(
              eq(schema.pqrsdRequests.status, 'vencida'),
              and(
                sql`${schema.pqrsdRequests.status} not in ('respondida', 'cerrada', 'vencida')`,
                lte(effectiveDueExpression(), now),
              ),
            ),
          ),
        )
      return row?.total ?? 0
    },
    upsertReport: async (period: string, totals: Record<string, unknown>) => {
      const generatedAt = new Date()
      await db
        .insert(schema.pqrsdReports)
        .values({ period, generatedAt, totals })
        .onConflictDoUpdate({
          target: schema.pqrsdReports.period,
          set: { generatedAt, totals, updatedAt: new Date() },
        })
    },
    exportRows: async (filters: AdminFilters, limit: number) => {
      return db
        .select({
          ...getTableColumns(schema.pqrsdRequests),
          assigneeName: schema.users.name,
          assignedAt: sql<Date | null>`(
            select max(${schema.pqrsdAssignments.assignedAt})
            from ${schema.pqrsdAssignments}
            where ${schema.pqrsdAssignments.requestId} = ${schema.pqrsdRequests.id}
          )`,
        })
        .from(schema.pqrsdRequests)
        .leftJoin(schema.users, eq(schema.users.id, schema.pqrsdRequests.assignedTo))
        .where(adminCondition(filters))
        .orderBy(desc(schema.pqrsdRequests.receivedAt))
        .limit(limit)
    },
  }
}

type AdminFilters = {
  status?: string
  type?: string
  assignedTo?: string
  dueBefore?: Date
  from?: Date
  to?: Date
  q?: string
  offset: number
  limit: number
}

function effectiveDueExpression() {
  return sql`coalesce(${schema.pqrsdRequests.extendedDueAt}, ${schema.pqrsdRequests.dueAt})`
}

function adminCondition(filters: AdminFilters) {
  return and(
    filters.status === undefined ? undefined : eq(schema.pqrsdRequests.status, filters.status),
    filters.type === undefined ? undefined : eq(schema.pqrsdRequests.type, filters.type),
    filters.assignedTo === undefined
      ? undefined
      : eq(schema.pqrsdRequests.assignedTo, filters.assignedTo),
    filters.dueBefore === undefined ? undefined : lte(effectiveDueExpression(), filters.dueBefore),
    filters.from === undefined ? undefined : gte(schema.pqrsdRequests.receivedAt, filters.from),
    filters.to === undefined ? undefined : lte(schema.pqrsdRequests.receivedAt, filters.to),
    filters.q === undefined
      ? undefined
      : or(
          ilike(schema.pqrsdRequests.radicado, `%${filters.q}%`),
          ilike(schema.pqrsdRequests.requesterEmail, `%${filters.q}%`),
          ilike(schema.pqrsdRequests.subject, `%${filters.q}%`),
        ),
  )
}
