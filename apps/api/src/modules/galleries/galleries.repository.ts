import { and, asc, count, desc, eq, ilike, inArray, isNull, ne } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createGalleriesRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      q?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.galleries.deletedAt),
        filters.q === undefined ? undefined : ilike(schema.galleries.title, `%${filters.q}%`),
      )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.galleries)
          .where(condition)
          .orderBy(desc(schema.galleries.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.galleries).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.galleries)
        .where(eq(schema.galleries.id, id))
        .limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.galleries)
        .where(and(eq(schema.galleries.slug, slug), isNull(schema.galleries.deletedAt)))
        .limit(1)
      return row
    },
    create: async (values: typeof schema.galleries.$inferInsert) => {
      const [row] = await db.insert(schema.galleries).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.galleries.$inferInsert>) => {
      const [row] = await db
        .update(schema.galleries)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.galleries.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.galleries)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.galleries.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.galleries)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.galleries.id, id))
        .returning()
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.galleries.id })
        .from(schema.galleries)
        .where(
          and(
            eq(schema.galleries.slug, slug),
            isNull(schema.galleries.deletedAt),
            exceptId === undefined ? undefined : ne(schema.galleries.id, exceptId),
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
      return row.contentType !== 'gallery' || row.contentId !== contentId
    },
    itemsFor: async (galleryIds: string[]) => {
      if (galleryIds.length === 0) return []
      return db
        .select()
        .from(schema.galleryItems)
        .where(inArray(schema.galleryItems.galleryId, galleryIds))
        .orderBy(asc(schema.galleryItems.position), asc(schema.galleryItems.createdAt))
    },
    findItemById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.galleryItems)
        .where(eq(schema.galleryItems.id, id))
        .limit(1)
      return row
    },
    maxPosition: async (galleryId: string) => {
      const [row] = await db
        .select({ position: schema.galleryItems.position })
        .from(schema.galleryItems)
        .where(eq(schema.galleryItems.galleryId, galleryId))
        .orderBy(desc(schema.galleryItems.position))
        .limit(1)
      return row?.position ?? -1
    },
    createItem: async (values: typeof schema.galleryItems.$inferInsert) => {
      const [row] = await db.insert(schema.galleryItems).values(values).returning()
      return row
    },
    updateItem: async (id: string, patch: Partial<typeof schema.galleryItems.$inferInsert>) => {
      const [row] = await db
        .update(schema.galleryItems)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.galleryItems.id, id))
        .returning()
      return row
    },
    reorder: async (entries: { id: string; position: number }[]) => {
      for (const entry of entries) {
        await db
          .update(schema.galleryItems)
          .set({ position: entry.position, updatedAt: new Date() })
          .where(eq(schema.galleryItems.id, entry.id))
      }
    },
    deleteItem: async (id: string) => {
      await db.delete(schema.galleryItems).where(eq(schema.galleryItems.id, id))
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.galleries).where(eq(schema.galleries.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'gallery', contentId: id, url, })
        }
        return row
      })
    },
  }
}
