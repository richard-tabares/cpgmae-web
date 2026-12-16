import { and, count, eq, ilike, inArray, isNull, ne } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createMenusRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      q?: string
      location?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.menus.deletedAt),
        filters.q === undefined ? undefined : ilike(schema.menus.name, `%${filters.q}%`),
        filters.location === undefined ? undefined : eq(schema.menus.location, filters.location),
      )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.menus)
          .where(condition)
          .orderBy(schema.menus.name)
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.menus).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.menus).where(eq(schema.menus.id, id)).limit(1)
      return row
    },
    findByLocation: async (location: string) => {
      const [row] = await db
        .select()
        .from(schema.menus)
        .where(and(eq(schema.menus.location, location), isNull(schema.menus.deletedAt)))
        .orderBy(schema.menus.createdAt)
        .limit(1)
      return row
    },
    create: async (values: typeof schema.menus.$inferInsert) => {
      const [row] = await db.insert(schema.menus).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.menus.$inferInsert>) => {
      const [row] = await db
        .update(schema.menus)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.menus.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.menus)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.menus.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.menus)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.menus.id, id))
        .returning()
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.menus.id })
        .from(schema.menus)
        .where(
          and(
            eq(schema.menus.slug, slug),
            isNull(schema.menus.deletedAt),
            exceptId === undefined ? undefined : ne(schema.menus.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    itemsFor: async (menuIds: string[], includeDeleted = false) => {
      if (menuIds.length === 0) return []
      return db
        .select()
        .from(schema.menuItems)
        .where(
          and(
            inArray(schema.menuItems.menuId, menuIds),
            includeDeleted ? undefined : isNull(schema.menuItems.deletedAt),
          ),
        )
        .orderBy(schema.menuItems.position, schema.menuItems.createdAt)
    },
    findItemById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.menuItems)
        .where(eq(schema.menuItems.id, id))
        .limit(1)
      return row
    },
    createItem: async (values: typeof schema.menuItems.$inferInsert) => {
      const [row] = await db.insert(schema.menuItems).values(values).returning()
      return row
    },
    updateItem: async (id: string, patch: Partial<typeof schema.menuItems.$inferInsert>) => {
      const [row] = await db
        .update(schema.menuItems)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.menuItems.id, id))
        .returning()
      return row
    },
    softDeleteItem: async (id: string) => {
      const [row] = await db
        .update(schema.menuItems)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.menuItems.id, id))
        .returning()
      return row
    },
    restoreItem: async (id: string) => {
      const [row] = await db
        .update(schema.menuItems)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.menuItems.id, id))
        .returning()
      return row
    },
    countItems: async (menuId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.menuItems)
        .where(and(eq(schema.menuItems.menuId, menuId), isNull(schema.menuItems.deletedAt)))
      return row?.total ?? 0
    },
    countChildren: async (parentId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.menuItems)
        .where(and(eq(schema.menuItems.parentId, parentId), isNull(schema.menuItems.deletedAt)))
      return row?.total ?? 0
    },
    isRegisteredUrl: async (url: string) => {
      const [row] = await db
        .select({ id: schema.urlRegistry.id })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, url))
        .limit(1)
      return row !== undefined
    },
    reorder: async (entries: { id: string; parentId?: string | null; position: number }[]) => {
      for (const entry of entries) {
        await db
          .update(schema.menuItems)
          .set({
            position: entry.position,
            ...(entry.parentId === undefined ? {} : { parentId: entry.parentId }),
            updatedAt: new Date(),
          })
          .where(eq(schema.menuItems.id, entry.id))
      }
    },
    hardDelete: async (id: string) => {
      const [row] = await db.delete(schema.menus).where(eq(schema.menus.id, id)).returning()
      return row
    },
  }
}
