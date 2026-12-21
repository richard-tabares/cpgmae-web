import { and, asc, count, desc, eq, isNull } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createDirectoriesRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition =
        filters.includeDeleted === true ? undefined : isNull(schema.directoryEntries.deletedAt)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.directoryEntries)
          .where(condition)
          .orderBy(asc(schema.directoryEntries.position), asc(schema.directoryEntries.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.directoryEntries).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.directoryEntries)
        .where(eq(schema.directoryEntries.id, id))
        .limit(1)
      return row
    },
    maxPosition: async () => {
      const [row] = await db
        .select({ position: schema.directoryEntries.position })
        .from(schema.directoryEntries)
        .where(isNull(schema.directoryEntries.deletedAt))
        .orderBy(desc(schema.directoryEntries.position))
        .limit(1)
      return row?.position ?? -1
    },
    create: async (values: typeof schema.directoryEntries.$inferInsert) => {
      const [row] = await db.insert(schema.directoryEntries).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.directoryEntries.$inferInsert>) => {
      const [row] = await db
        .update(schema.directoryEntries)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.directoryEntries.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.directoryEntries)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(schema.directoryEntries.id, id),
            isNull(schema.directoryEntries.deletedAt),
          ),
        )
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.directoryEntries)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.directoryEntries.id, id))
        .returning()
      return row
    },
    reorder: async (entries: { id: string; position: number }[]) => {
      for (const entry of entries) {
        await db
          .update(schema.directoryEntries)
          .set({ position: entry.position, updatedAt: new Date() })
          .where(eq(schema.directoryEntries.id, entry.id))
      }
    },
  }
}
