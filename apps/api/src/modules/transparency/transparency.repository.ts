import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createTransparencyRepository(db: NodePgDatabase<typeof schema>) {
  return {
    listSections: async () => {
      return db
        .select()
        .from(schema.transparencySections)
        .orderBy(asc(schema.transparencySections.position))
    },
    countsBySection: async () => {
      return db
        .select({ sectionId: schema.transparencyItems.sectionId, total: count() })
        .from(schema.transparencyItems)
        .groupBy(schema.transparencyItems.sectionId)
    },
    listItems: async (sectionIds?: string[]) => {
      if (sectionIds !== undefined && sectionIds.length === 0) return []
      return db
        .select()
        .from(schema.transparencyItems)
        .where(
          sectionIds === undefined
            ? undefined
            : inArray(schema.transparencyItems.sectionId, sectionIds),
        )
        .orderBy(
          asc(schema.transparencyItems.sectionId),
          asc(schema.transparencyItems.position),
          asc(schema.transparencyItems.createdAt),
        )
    },
    findItemsByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select()
        .from(schema.transparencyItems)
        .where(inArray(schema.transparencyItems.id, ids))
    },
    findSectionByCode: async (code: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencySections)
        .where(eq(schema.transparencySections.code, code))
        .limit(1)
      return row
    },
    findSectionById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencySections)
        .where(eq(schema.transparencySections.id, id))
        .limit(1)
      return row
    },
    updateSection: async (
      id: string,
      patch: Partial<typeof schema.transparencySections.$inferInsert>,
    ) => {
      const [row] = await db
        .update(schema.transparencySections)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.transparencySections.id, id))
        .returning()
      return row
    },
    findItemById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencyItems)
        .where(eq(schema.transparencyItems.id, id))
        .limit(1)
      return row
    },
    findItem: async (sectionId: string, contentType: string, contentId: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencyItems)
        .where(
          and(
            eq(schema.transparencyItems.sectionId, sectionId),
            eq(schema.transparencyItems.contentType, contentType),
            eq(schema.transparencyItems.contentId, contentId),
          ),
        )
        .limit(1)
      return row
    },
    maxPosition: async (sectionId: string) => {
      const [row] = await db
        .select({ value: sql<number>`coalesce(max(${schema.transparencyItems.position}), -1)` })
        .from(schema.transparencyItems)
        .where(eq(schema.transparencyItems.sectionId, sectionId))
      return Number(row?.value ?? -1)
    },
    createItem: async (values: typeof schema.transparencyItems.$inferInsert) => {
      const [row] = await db.insert(schema.transparencyItems).values(values).returning()
      return row
    },
    deleteItem: async (id: string) => {
      const [row] = await db
        .delete(schema.transparencyItems)
        .where(eq(schema.transparencyItems.id, id))
        .returning()
      return row
    },
    reorderItems: async (items: { id: string; position: number }[]) => {
      for (const item of items) {
        await db
          .update(schema.transparencyItems)
          .set({ position: item.position, updatedAt: new Date() })
          .where(eq(schema.transparencyItems.id, item.id))
      }
    },
    listActiveContents: async ({
      contentType,
      q,
      limit = 20,
    }: {
      contentType: string
      q?: string
      limit?: number
    }) => {
      const conditions = [eq(schema.searchDocuments.contentType, contentType)]
      if (q !== undefined && q.trim().length > 0) {
        const pattern = `%${q.trim().replace(/[\\%_]/g, (match) => `\\${match}`)}%`
        conditions.push(
          or(
            ilike(schema.searchDocuments.title, pattern),
            ilike(schema.searchDocuments.summary, pattern),
          ) as NonNullable<ReturnType<typeof or>>,
        )
      }
      return db
        .select({
          contentId: schema.searchDocuments.contentId,
          contentType: schema.searchDocuments.contentType,
          title: schema.searchDocuments.title,
          url: schema.searchDocuments.url,
          publishedAt: schema.searchDocuments.publishedAt,
        })
        .from(schema.searchDocuments)
        .where(and(...conditions))
        .orderBy(desc(schema.searchDocuments.publishedAt), asc(schema.searchDocuments.title))
        .limit(limit)
    },
    findContents: async (items: { contentType: string; contentId: string }[]) => {
      if (items.length === 0) return []
      const condition = or(
        ...items.map((item) =>
          and(
            eq(schema.searchDocuments.contentType, item.contentType),
            eq(schema.searchDocuments.contentId, item.contentId),
          ),
        ),
      )
      return db
        .select({
          contentType: schema.searchDocuments.contentType,
          contentId: schema.searchDocuments.contentId,
          title: schema.searchDocuments.title,
          summary: schema.searchDocuments.summary,
          url: schema.searchDocuments.url,
          publishedAt: schema.searchDocuments.publishedAt,
          mediaVisibility: schema.media.visibility,
          mediaDeletedAt: schema.media.deletedAt,
          documentDeletedAt: schema.documents.deletedAt,
        })
        .from(schema.searchDocuments)
        .leftJoin(
          schema.documents,
          and(
            eq(schema.documents.id, schema.searchDocuments.contentId),
            eq(schema.searchDocuments.contentType, 'document'),
          ),
        )
        .leftJoin(schema.media, eq(schema.media.id, schema.documents.mediaId))
        .where(condition)
        .orderBy(desc(schema.searchDocuments.publishedAt))
    },
  }
}
