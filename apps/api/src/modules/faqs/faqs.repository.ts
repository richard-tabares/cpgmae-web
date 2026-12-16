import { and, asc, count, desc, eq, ilike, isNull, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createFaqsRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      q?: string
      category?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.faqs.deletedAt),
        filters.q === undefined
          ? undefined
          : or(
              ilike(schema.faqs.question, `%${filters.q}%`),
              ilike(schema.faqs.answerText, `%${filters.q}%`),
            ),
        filters.category === undefined ? undefined : eq(schema.faqs.category, filters.category),
      )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.faqs)
          .where(condition)
          .orderBy(asc(schema.faqs.category), asc(schema.faqs.position), asc(schema.faqs.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.faqs).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.faqs).where(eq(schema.faqs.id, id)).limit(1)
      return row
    },
    maxPosition: async (category: string) => {
      const [row] = await db
        .select({ position: schema.faqs.position })
        .from(schema.faqs)
        .where(and(eq(schema.faqs.category, category), isNull(schema.faqs.deletedAt)))
        .orderBy(desc(schema.faqs.position))
        .limit(1)
      return row?.position ?? -1
    },
    create: async (values: typeof schema.faqs.$inferInsert) => {
      const [row] = await db.insert(schema.faqs).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.faqs.$inferInsert>) => {
      const [row] = await db
        .update(schema.faqs)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.faqs.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.faqs)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.faqs.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.faqs)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.faqs.id, id))
        .returning()
      return row
    },
    reorder: async (entries: { id: string; position: number }[]) => {
      for (const entry of entries) {
        await db
          .update(schema.faqs)
          .set({ position: entry.position, updatedAt: new Date() })
          .where(eq(schema.faqs.id, entry.id))
      }
    },
    hardDelete: async (id: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.faqs).where(eq(schema.faqs.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'faq', contentId: id, })
        }
        return row
      })
    },
  }
}
