import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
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
    listSubsections: async (sectionIds?: string[]) => {
      if (sectionIds !== undefined && sectionIds.length === 0) return []
      return db
        .select()
        .from(schema.transparencySubsections)
        .where(
          sectionIds === undefined
            ? undefined
            : inArray(schema.transparencySubsections.sectionId, sectionIds),
        )
        .orderBy(
          asc(schema.transparencySubsections.sectionId),
          asc(schema.transparencySubsections.position),
          asc(schema.transparencySubsections.createdAt),
        )
    },
    findSubsectionById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencySubsections)
        .where(eq(schema.transparencySubsections.id, id))
        .limit(1)
      return row
    },
    findSubsectionsByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select()
        .from(schema.transparencySubsections)
        .where(inArray(schema.transparencySubsections.id, ids))
    },
    createSubsection: async (values: typeof schema.transparencySubsections.$inferInsert) => {
      const [row] = await db.insert(schema.transparencySubsections).values(values).returning()
      return row
    },
    updateSubsection: async (
      id: string,
      patch: Partial<typeof schema.transparencySubsections.$inferInsert>,
    ) => {
      const [row] = await db
        .update(schema.transparencySubsections)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.transparencySubsections.id, id))
        .returning()
      return row
    },
    deleteSubsection: async (id: string) => {
      const [row] = await db
        .delete(schema.transparencySubsections)
        .where(eq(schema.transparencySubsections.id, id))
        .returning()
      return row
    },
    maxSubsectionPosition: async (sectionId: string) => {
      const [row] = await db
        .select({
          value: sql<number>`coalesce(max(${schema.transparencySubsections.position}), -1)`,
        })
        .from(schema.transparencySubsections)
        .where(eq(schema.transparencySubsections.sectionId, sectionId))
      return Number(row?.value ?? -1)
    },
    reorderSubsections: async (items: { id: string; position: number }[]) => {
      for (const item of items) {
        await db
          .update(schema.transparencySubsections)
          .set({ position: item.position, updatedAt: new Date() })
          .where(eq(schema.transparencySubsections.id, item.id))
      }
    },
    listItems: async (subsectionIds?: string[]) => {
      if (subsectionIds !== undefined && subsectionIds.length === 0) return []
      return db
        .select()
        .from(schema.transparencyItems)
        .where(
          subsectionIds === undefined
            ? undefined
            : inArray(schema.transparencyItems.subsectionId, subsectionIds),
        )
        .orderBy(
          asc(schema.transparencyItems.subsectionId),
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
    findItemById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencyItems)
        .where(eq(schema.transparencyItems.id, id))
        .limit(1)
      return row
    },
    findItem: async (subsectionId: string, contentType: string, contentId: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencyItems)
        .where(
          and(
            eq(schema.transparencyItems.subsectionId, subsectionId),
            eq(schema.transparencyItems.contentType, contentType),
            eq(schema.transparencyItems.contentId, contentId),
          ),
        )
        .limit(1)
      return row
    },
    findItemBySubsection: async (subsectionId: string) => {
      const [row] = await db
        .select()
        .from(schema.transparencyItems)
        .where(eq(schema.transparencyItems.subsectionId, subsectionId))
        .limit(1)
      return row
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
    listActiveMedia: async ({ q, limit = 50 }: { q?: string; limit?: number } = {}) => {
      const conditions = [isNull(schema.media.deletedAt)]
      if (q !== undefined && q.trim().length > 0) {
        const pattern = `%${q.trim().replace(/[\\%_]/g, (match) => `\\${match}`)}%`
        conditions.push(
          or(
            ilike(schema.media.originalName, pattern),
            ilike(schema.media.title, pattern),
            ilike(schema.media.description, pattern),
          ) as NonNullable<ReturnType<typeof or>>,
        )
      }
      return db
        .select({
          id: schema.media.id,
          originalName: schema.media.originalName,
          title: schema.media.title,
          caption: schema.media.caption,
          altText: schema.media.altText,
          description: schema.media.description,
          kind: schema.media.kind,
          visibility: schema.media.visibility,
          documentType: schema.media.documentType,
          publicationDate: schema.media.publicationDate,
          createdAt: schema.media.createdAt,
        })
        .from(schema.media)
        .where(and(...conditions))
        .orderBy(desc(schema.media.createdAt))
        .limit(limit)
    },
    findMediaByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db.select().from(schema.media).where(inArray(schema.media.id, ids))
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
        })
        .from(schema.searchDocuments)
        .where(condition)
        .orderBy(desc(schema.searchDocuments.publishedAt))
    },
  }
}
