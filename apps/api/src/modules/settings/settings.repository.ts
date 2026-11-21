import { and, asc, eq, isNull } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createSettingsRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: { publicOnly?: boolean; includeDeleted?: boolean }) => {
      return db
        .select()
        .from(schema.settings)
        .where(
          and(
            filters.includeDeleted === true ? undefined : isNull(schema.settings.deletedAt),
            filters.publicOnly === true ? eq(schema.settings.scope, 'public') : undefined,
          ),
        )
        .orderBy(asc(schema.settings.key))
    },
    findByKey: async (key: string) => {
      const [row] = await db
        .select()
        .from(schema.settings)
        .where(and(eq(schema.settings.key, key), isNull(schema.settings.deletedAt)))
        .limit(1)
      return row
    },
    update: async (key: string, patch: Partial<typeof schema.settings.$inferInsert>) => {
      const [row] = await db
        .update(schema.settings)
        .set({ ...patch, updatedAt: new Date() })
        .where(and(eq(schema.settings.key, key), isNull(schema.settings.deletedAt)))
        .returning()
      return row
    },
    softDelete: async (key: string) => {
      const [row] = await db
        .update(schema.settings)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(schema.settings.key, key), isNull(schema.settings.deletedAt)))
        .returning()
      return row
    },
  }
}
