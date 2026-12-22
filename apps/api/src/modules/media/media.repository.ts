import { and, count, desc, eq, ilike, inArray, isNull, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createMediaRepository(db: NodePgDatabase<typeof schema>) {
  return {
    create: async (values: typeof schema.media.$inferInsert) => {
      const [row] = await db.insert(schema.media).values(values).returning()
      return row
    },
    list: async (filters: {
      q?: string
      kind?: 'image' | 'document'
      visibility?: 'public' | 'private'
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.media.deletedAt),
        filters.q === undefined
          ? undefined
          : or(
              ilike(schema.media.originalName, `%${filters.q}%`),
              ilike(schema.media.title, `%${filters.q}%`),
            ),
        filters.kind === undefined ? undefined : eq(schema.media.kind, filters.kind),
        filters.visibility === undefined
          ? undefined
          : eq(schema.media.visibility, filters.visibility),
      )

      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.media)
          .where(condition)
          .orderBy(desc(schema.media.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.media).where(condition),
      ])

      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.media)
        .where(and(eq(schema.media.id, id), isNull(schema.media.deletedAt)))
        .limit(1)
      return row
    },
    findByIdIncludingDeleted: async (id: string) => {
      const [row] = await db.select().from(schema.media).where(eq(schema.media.id, id)).limit(1)
      return row
    },
    findPublicDocumentsByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select()
        .from(schema.media)
        .where(
          and(
            inArray(schema.media.id, ids),
            eq(schema.media.kind, 'document'),
            eq(schema.media.visibility, 'public'),
            isNull(schema.media.deletedAt),
          ),
        )
    },
    update: async (id: string, patch: Partial<typeof schema.media.$inferInsert>) => {
      const [row] = await db
        .update(schema.media)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.media.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.media)
        .set({ deletedAt: null, visibility: 'private', updatedAt: new Date() })
        .where(eq(schema.media.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.media)
        .set({ deletedAt: new Date(), visibility: 'private', updatedAt: new Date() })
        .where(eq(schema.media.id, id))
        .returning()
      return row
    },
    setVisibility: async (id: string, visibility: 'public' | 'private') => {
      await db
        .update(schema.media)
        .set({ visibility, updatedAt: new Date() })
        .where(eq(schema.media.id, id))
    },
    countByChecksum: async (checksumSha256: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.media)
        .where(and(eq(schema.media.checksumSha256, checksumSha256), isNull(schema.media.deletedAt)))
      return row?.total ?? 0
    },
    countPageNewsReferences: async (mediaId: string) => {
      const [pageDocuments, newsDocuments, newsImages] = await Promise.all([
        db
          .select({ total: count() })
          .from(schema.pageDocuments)
          .where(eq(schema.pageDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsDocuments)
          .where(eq(schema.newsDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsImages)
          .where(eq(schema.newsImages.mediaId, mediaId)),
      ])
      return (
        (pageDocuments[0]?.total ?? 0) +
        (newsDocuments[0]?.total ?? 0) +
        (newsImages[0]?.total ?? 0)
      )
    },
    countDocumentReferences: async (mediaId: string) => {
      const [pageDocuments, newsDocuments, newsImages, transparencyItems] = await Promise.all([
        db
          .select({ total: count() })
          .from(schema.pageDocuments)
          .where(eq(schema.pageDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsDocuments)
          .where(eq(schema.newsDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsImages)
          .where(eq(schema.newsImages.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.transparencyItems)
          .where(
            and(
              eq(schema.transparencyItems.contentType, 'media'),
              eq(schema.transparencyItems.contentId, mediaId),
            ),
          ),
      ])
      return (
        (pageDocuments[0]?.total ?? 0) +
        (newsDocuments[0]?.total ?? 0) +
        (newsImages[0]?.total ?? 0) +
        (transparencyItems[0]?.total ?? 0)
      )
    },
    countAllReferences: async (mediaId: string) => {
      const [
        pageDocuments,
        newsDocuments,
        newsImages,
        news,
        events,
        galleries,
        galleryItems,
        contractDocuments,
        norms,
        normComments,
        plans,
        reports,
        projects,
        datasetResources,
        pqrsdAttachments,
        transparencyItems,
      ] = await Promise.all([
        db
          .select({ total: count() })
          .from(schema.pageDocuments)
          .where(eq(schema.pageDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsDocuments)
          .where(eq(schema.newsDocuments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.newsImages)
          .where(eq(schema.newsImages.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.news)
          .where(eq(schema.news.coverMediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.events)
          .where(eq(schema.events.coverMediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.galleries)
          .where(eq(schema.galleries.coverMediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.galleryItems)
          .where(eq(schema.galleryItems.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.contractDocuments)
          .where(eq(schema.contractDocuments.mediaId, mediaId)),
        db.select({ total: count() }).from(schema.norms).where(eq(schema.norms.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.normComments)
          .where(eq(schema.normComments.mediaId, mediaId)),
        db.select({ total: count() }).from(schema.plans).where(eq(schema.plans.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.reports)
          .where(eq(schema.reports.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.projects)
          .where(eq(schema.projects.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.datasetResources)
          .where(eq(schema.datasetResources.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.pqrsdAttachments)
          .where(eq(schema.pqrsdAttachments.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.transparencyItems)
          .where(
            and(
              eq(schema.transparencyItems.contentType, 'media'),
              eq(schema.transparencyItems.contentId, mediaId),
            ),
          ),
      ])
      return [
        pageDocuments,
        newsDocuments,
        newsImages,
        news,
        events,
        galleries,
        galleryItems,
        contractDocuments,
        norms,
        normComments,
        plans,
        reports,
        projects,
        datasetResources,
        pqrsdAttachments,
        transparencyItems,
      ].reduce((sum, rows) => sum + (rows[0]?.total ?? 0), 0)
    },
    hardDelete: async (id: string) => {
      const [row] = await db.delete(schema.media).where(eq(schema.media.id, id)).returning()
      return row
    },
  }
}
