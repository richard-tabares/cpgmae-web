import { and, asc, count, desc, eq, ilike, isNull, ne, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createEventsRepository(db: NodePgDatabase<typeof schema>) {
  function periodCondition(period?: string) {
    if (period === 'upcoming') {
      return sql`coalesce(${schema.events.endAt}, ${schema.events.startAt} + case when ${schema.events.allDay} then interval '1 day' else interval '0' end) >= now()`
    }
    if (period === 'past') {
      return sql`coalesce(${schema.events.endAt}, ${schema.events.startAt} + case when ${schema.events.allDay} then interval '1 day' else interval '0' end) < now()`
    }
    return undefined
  }

  return {
    list: async (filters: {
      q?: string
      period?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.events.deletedAt),
        filters.q === undefined ? undefined : ilike(schema.events.title, `%${filters.q}%`),
        periodCondition(filters.period),
      )
      const order =
        filters.period === 'past' ? desc(schema.events.startAt) : asc(schema.events.startAt)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.events)
          .where(condition)
          .orderBy(order)
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.events).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.events).where(eq(schema.events.id, id)).limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.events)
        .where(and(eq(schema.events.slug, slug), isNull(schema.events.deletedAt)))
        .limit(1)
      return row
    },
    create: async (values: typeof schema.events.$inferInsert) => {
      const [row] = await db.insert(schema.events).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.events.$inferInsert>) => {
      const [row] = await db
        .update(schema.events)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.events.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.events)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.events.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.events)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.events.id, id))
        .returning()
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.events.id })
        .from(schema.events)
        .where(
          and(
            eq(schema.events.slug, slug),
            isNull(schema.events.deletedAt),
            exceptId === undefined ? undefined : ne(schema.events.id, exceptId),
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
      return row.contentType !== 'event' || row.contentId !== contentId
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.events).where(eq(schema.events.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'event', contentId: id, url, })
        }
        return row
      })
    },
  }
}
