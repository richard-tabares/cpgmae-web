import { and, asc, count, desc, eq, ilike, inArray, isNull, lte, ne } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

type DocumentInput = { mediaId: string; title: string }

function documentRows(pageId: string, documents: DocumentInput[]) {
  return documents.map((document, position) => ({
    pageId,
    mediaId: document.mediaId,
    title: document.title,
    position,
  }))
}

export function createPagesRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    section?: string
    includeDeleted?: boolean
    publishedOnly?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.pages.deletedAt),
      filters.publishedOnly === true ? lte(schema.pages.publishedAt, new Date()) : undefined,
      filters.q === undefined ? undefined : ilike(schema.pages.title, `%${filters.q}%`),
      filters.section === undefined ? undefined : eq(schema.pages.section, filters.section),
    )
  }

  return {
    list: async (filters: {
      q?: string
      section?: string
      includeDeleted?: boolean
      publishedOnly?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.pages)
          .where(condition)
          .orderBy(desc(schema.pages.publishedAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.pages).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    documentsFor: async (pageIds: string[], publicOnly = false) => {
      if (pageIds.length === 0) return []
      return db
        .select({
          pageId: schema.pageDocuments.pageId,
          mediaId: schema.pageDocuments.mediaId,
          title: schema.pageDocuments.title,
          position: schema.pageDocuments.position,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
          extension: schema.media.extension,
          sizeBytes: schema.media.sizeBytes,
        })
        .from(schema.pageDocuments)
        .innerJoin(schema.media, eq(schema.media.id, schema.pageDocuments.mediaId))
        .where(
          and(
            inArray(schema.pageDocuments.pageId, pageIds),
            publicOnly ? eq(schema.media.visibility, 'public') : undefined,
            publicOnly ? isNull(schema.media.deletedAt) : undefined,
          ),
        )
        .orderBy(asc(schema.pageDocuments.pageId), asc(schema.pageDocuments.position))
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.pages).where(eq(schema.pages.id, id)).limit(1)
      return row
    },
    findBySlug: async (slug: string, publishedOnly = false) => {
      const [row] = await db
        .select()
        .from(schema.pages)
        .where(
          and(
            eq(schema.pages.slug, slug),
            isNull(schema.pages.deletedAt),
            publishedOnly ? lte(schema.pages.publishedAt, new Date()) : undefined,
          ),
        )
        .limit(1)
      return row
    },
    create: async (values: typeof schema.pages.$inferInsert, documents: DocumentInput[] = []) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.insert(schema.pages).values(values).returning()
        if (row === undefined) return row
        if (documents.length > 0) {
          await tx.insert(schema.pageDocuments).values(documentRows(row.id, documents))
        }
        return row
      })
    },
    update: async (
      id: string,
      patch: Partial<typeof schema.pages.$inferInsert>,
      documents?: DocumentInput[],
    ) => {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .update(schema.pages)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(schema.pages.id, id))
          .returning()
        if (row === undefined) return row
        if (documents !== undefined) {
          await tx.delete(schema.pageDocuments).where(eq(schema.pageDocuments.pageId, id))
          if (documents.length > 0) {
            await tx.insert(schema.pageDocuments).values(documentRows(id, documents))
          }
        }
        return row
      })
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.pages)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.pages.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.pages)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.pages.id, id))
        .returning()
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.pages.id })
        .from(schema.pages)
        .where(
          and(
            eq(schema.pages.slug, slug),
            isNull(schema.pages.deletedAt),
            exceptId === undefined ? undefined : ne(schema.pages.id, exceptId),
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
      return row.contentType !== 'page' || row.contentId !== contentId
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
        const [row] = await tx.delete(schema.pages).where(eq(schema.pages.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'page', contentId: id, url })
        }
        return row
      })
    },
  }
}
