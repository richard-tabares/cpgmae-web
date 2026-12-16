import { and, count, desc, eq, gte, ilike, isNull, lte, ne, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createReportsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    type?: string
    period?: string
    year?: number
    includeDeleted?: boolean
  }) {
    const year = filters.year

    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.reports.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.reports.title, `%${filters.q}%`),
            ilike(schema.reports.period, `%${filters.q}%`),
          ),
      filters.type === undefined ? undefined : eq(schema.reports.type, filters.type),
      filters.period === undefined ? undefined : eq(schema.reports.period, filters.period),
      year === undefined
        ? undefined
        : or(
            ilike(schema.reports.period, `%${year}%`),
            and(
              gte(schema.reports.publicationDate, `${year}-01-01`),
              lte(schema.reports.publicationDate, `${year}-12-31`),
            ),
          ),
    )
  }

  return {
    list: async (filters: {
      q?: string
      type?: string
      period?: string
      year?: number
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.reports)
          .where(condition)
          .orderBy(desc(schema.reports.publicationDate), desc(schema.reports.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.reports).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.reports).where(eq(schema.reports.id, id)).limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.reports)
        .where(and(eq(schema.reports.slug, slug), isNull(schema.reports.deletedAt)))
        .limit(1)
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.reports.id })
        .from(schema.reports)
        .where(
          and(
            eq(schema.reports.slug, slug),
            isNull(schema.reports.deletedAt),
            exceptId === undefined ? undefined : ne(schema.reports.id, exceptId),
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
      return row.contentType !== 'report' || row.contentId !== contentId
    },
    create: async (values: typeof schema.reports.$inferInsert) => {
      const [row] = await db.insert(schema.reports).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.reports.$inferInsert>) => {
      const [row] = await db
        .update(schema.reports)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.reports.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.reports)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.reports.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.reports)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.reports.id, id))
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
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.reports).where(eq(schema.reports.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'report', contentId: id, url, })
        }
        return row
      })
    },
  }
}
