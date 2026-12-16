import { and, count, eq, ilike, isNull, ne, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createRedirectsRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      q?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.redirects.deletedAt),
        filters.q === undefined
          ? undefined
          : or(
              ilike(schema.redirects.fromPath, `%${filters.q}%`),
              ilike(schema.redirects.toPath, `%${filters.q}%`),
            ),
      )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.redirects)
          .where(condition)
          .orderBy(schema.redirects.fromPath)
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.redirects).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.id, id))
        .limit(1)
      return row
    },
    findActiveByFromPath: async (fromPath: string) => {
      const [row] = await db
        .select()
        .from(schema.redirects)
        .where(and(eq(schema.redirects.fromPath, fromPath), isNull(schema.redirects.deletedAt)))
        .limit(1)
      return row
    },
    fromPathExists: async (fromPath: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.redirects.id })
        .from(schema.redirects)
        .where(
          and(
            eq(schema.redirects.fromPath, fromPath),
            isNull(schema.redirects.deletedAt),
            exceptId === undefined ? undefined : ne(schema.redirects.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    isRegisteredContentUrl: async (url: string) => {
      const [row] = await db
        .select({ contentType: schema.urlRegistry.contentType })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, url))
        .limit(1)
      return row !== undefined && row.contentType !== 'redirect'
    },
    create: async (values: typeof schema.redirects.$inferInsert) => {
      const [row] = await db.insert(schema.redirects).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.redirects.$inferInsert>) => {
      const [row] = await db
        .update(schema.redirects)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.redirects.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.redirects)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.redirects.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.redirects)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.redirects.id, id))
        .returning()
      return row
    },
    hardDelete: async (id: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.redirects).where(eq(schema.redirects.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'redirect', contentId: id, })
        }
        return row
      })
    },
  }
}
