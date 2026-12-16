import { and, count, desc, eq, gte, ilike, isNull, lte, ne, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createProjectsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    status?: string
    year?: number
    includeDeleted?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.projects.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.projects.name, `%${filters.q}%`),
            ilike(schema.projects.descriptionText, `%${filters.q}%`),
          ),
      filters.status === undefined ? undefined : eq(schema.projects.status, filters.status),
      filters.year === undefined
        ? undefined
        : and(
            gte(schema.projects.endDate, `${filters.year}-01-01`),
            lte(schema.projects.startDate, `${filters.year}-12-31`),
          ),
    )
  }

  return {
    list: async (filters: {
      q?: string
      status?: string
      year?: number
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.projects)
          .where(condition)
          .orderBy(desc(schema.projects.startDate), desc(schema.projects.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.projects).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.id, id))
        .limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.projects)
        .where(and(eq(schema.projects.slug, slug), isNull(schema.projects.deletedAt)))
        .limit(1)
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.projects.id })
        .from(schema.projects)
        .where(
          and(
            eq(schema.projects.slug, slug),
            isNull(schema.projects.deletedAt),
            exceptId === undefined ? undefined : ne(schema.projects.id, exceptId),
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
      return row.contentType !== 'project' || row.contentId !== contentId
    },
    create: async (values: typeof schema.projects.$inferInsert) => {
      const [row] = await db.insert(schema.projects).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.projects.$inferInsert>) => {
      const [row] = await db
        .update(schema.projects)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.projects.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.projects)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.projects.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.projects)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.projects.id, id))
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
        const [row] = await tx.delete(schema.projects).where(eq(schema.projects.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'project', contentId: id, url, })
        }
        return row
      })
    },
  }
}
