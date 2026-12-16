import { and, asc, count, desc, eq, ilike, isNull, ne, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createNormsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    type?: string
    year?: number
    validityStatus?: string
    includeDeleted?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.norms.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.norms.epigraph, `%${filters.q}%`),
            ilike(schema.norms.number, `%${filters.q}%`),
            ilike(schema.norms.issuingEntity, `%${filters.q}%`),
          ),
      filters.type === undefined ? undefined : eq(schema.norms.type, filters.type),
      filters.year === undefined ? undefined : eq(schema.norms.year, filters.year),
      filters.validityStatus === undefined
        ? undefined
        : eq(schema.norms.validityStatus, filters.validityStatus),
    )
  }

  return {
    list: async (filters: {
      q?: string
      type?: string
      year?: number
      validityStatus?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.norms)
          .where(condition)
          .orderBy(desc(schema.norms.publicationDate), desc(schema.norms.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.norms).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.norms).where(eq(schema.norms.id, id)).limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.norms)
        .where(and(eq(schema.norms.slug, slug), isNull(schema.norms.deletedAt)))
        .limit(1)
      return row
    },
    normExists: async (type: string, number: string, year: number, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.norms.id })
        .from(schema.norms)
        .where(
          and(
            eq(schema.norms.type, type),
            eq(schema.norms.number, number),
            eq(schema.norms.year, year),
            exceptId === undefined ? undefined : ne(schema.norms.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.norms.id })
        .from(schema.norms)
        .where(
          and(
            eq(schema.norms.slug, slug),
            isNull(schema.norms.deletedAt),
            exceptId === undefined ? undefined : ne(schema.norms.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    isUrlReserved: async (url: string, contentId?: string) => {
      const [row] = await db
        .select({
          contentType: schema.urlRegistry.contentType,
          contentId: schema.urlRegistry.contentId,
        })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, url))
        .limit(1)
      if (row === undefined) return false
      return row.contentType !== 'norm' || row.contentId !== contentId
    },
    create: async (values: typeof schema.norms.$inferInsert) => {
      const [row] = await db.insert(schema.norms).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.norms.$inferInsert>) => {
      const [row] = await db
        .update(schema.norms)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.norms.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.norms)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.norms.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.norms)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.norms.id, id))
        .returning()
      return row
    },
    createRedirect: async (fromPath: string, toPath: string) => {
      const [existing] = await db
        .select({ id: schema.redirects.id })
        .from(schema.redirects)
        .where(and(eq(schema.redirects.fromPath, fromPath), isNull(schema.redirects.deletedAt)))
        .limit(1)
      if (existing === undefined) {
        await db.insert(schema.redirects).values({
          fromPath,
          toPath,
          statusCode: 301,
          reason: 'slug_change',
        })
        return
      }
      await db
        .update(schema.redirects)
        .set({ toPath, statusCode: 301, updatedAt: new Date() })
        .where(eq(schema.redirects.id, existing.id))
    },
    findCommentById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.normComments)
        .where(eq(schema.normComments.id, id))
        .limit(1)
      return row
    },
    listComments: async (filters: {
      normId?: string
      status?: string
      offset: number
      limit: number
    }) => {
      const condition = and(
        isNull(schema.normComments.deletedAt),
        filters.normId === undefined ? undefined : eq(schema.normComments.normId, filters.normId),
        filters.status === undefined ? undefined : eq(schema.normComments.status, filters.status),
      )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.normComments)
          .where(condition)
          .orderBy(desc(schema.normComments.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.normComments).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    createComment: async (values: typeof schema.normComments.$inferInsert) => {
      const [row] = await db.insert(schema.normComments).values(values).returning()
      return row
    },
    updateComment: async (id: string, patch: Partial<typeof schema.normComments.$inferInsert>) => {
      const [row] = await db
        .update(schema.normComments)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.normComments.id, id))
        .returning()
      return row
    },
    findProjectForNorm: async (normId: string) => {
      const [row] = await db
        .select()
        .from(schema.normComments)
        .where(
          and(
            eq(schema.normComments.normId, normId),
            eq(schema.normComments.commentType, 'proyecto_normativo'),
            ne(schema.normComments.status, 'rechazado'),
            isNull(schema.normComments.deletedAt),
          ),
        )
        .orderBy(desc(schema.normComments.createdAt))
        .limit(1)
      return row
    },
    listPublicProjects: async (filters: { offset: number; limit: number }) => {
      const condition = and(
        eq(schema.normComments.commentType, 'proyecto_normativo'),
        ne(schema.normComments.status, 'rechazado'),
        isNull(schema.normComments.deletedAt),
        isNull(schema.norms.deletedAt),
      )
      const [rows, totals] = await Promise.all([
        db
          .select({
            id: schema.normComments.id,
            normId: schema.normComments.normId,
            normSlug: schema.norms.slug,
            normTitle: schema.norms.epigraph,
            title: schema.normComments.title,
            body: schema.normComments.body,
            commentPeriodStart: schema.normComments.commentPeriodStart,
            commentPeriodEnd: schema.normComments.commentPeriodEnd,
          })
          .from(schema.normComments)
          .leftJoin(schema.norms, eq(schema.norms.id, schema.normComments.normId))
          .where(condition)
          .orderBy(desc(schema.normComments.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db
          .select({ total: count() })
          .from(schema.normComments)
          .leftJoin(schema.norms, eq(schema.norms.id, schema.normComments.normId))
          .where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    approvedComments: async (normId: string) => {
      return db
        .select()
        .from(schema.normComments)
        .where(
          and(
            eq(schema.normComments.normId, normId),
            eq(schema.normComments.commentType, 'comentario'),
            eq(schema.normComments.status, 'aprobado'),
            isNull(schema.normComments.deletedAt),
          ),
        )
        .orderBy(asc(schema.normComments.createdAt))
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.norms).where(eq(schema.norms.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'norm', contentId: id, url, })
        }
        return row
      })
    },
    countComments: async (normId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.normComments)
        .where(eq(schema.normComments.normId, normId))
      return row?.total ?? 0
    },
  }
}
