import { and, asc, count, desc, eq, ilike, inArray, isNull, lte, ne } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

type DocumentInput = { mediaId: string; title: string }
type ImageInput = { mediaId: string }

function documentRows(newsId: string, documents: DocumentInput[]) {
  return documents.map((document, position) => ({
    newsId,
    mediaId: document.mediaId,
    title: document.title,
    position,
  }))
}

function imageRows(newsId: string, images: ImageInput[]) {
  return images.map((image, position) => ({
    newsId,
    mediaId: image.mediaId,
    position,
  }))
}

export function createNewsRepository(db: NodePgDatabase<typeof schema>) {
  function categoryIdsForSlug(slug: string) {
    return db
      .select({ newsId: schema.newsCategoryLinks.newsId })
      .from(schema.newsCategoryLinks)
      .innerJoin(
        schema.newsCategories,
        eq(schema.newsCategories.id, schema.newsCategoryLinks.categoryId),
      )
      .where(and(eq(schema.newsCategories.slug, slug), isNull(schema.newsCategories.deletedAt)))
  }

  function newsIdsWithCategory() {
    return db
      .select({ newsId: schema.newsCategoryLinks.newsId })
      .from(schema.newsCategoryLinks)
      .innerJoin(
        schema.newsCategories,
        eq(schema.newsCategories.id, schema.newsCategoryLinks.categoryId),
      )
      .where(isNull(schema.newsCategories.deletedAt))
  }

  function tagIdsForSlug(slug: string) {
    return db
      .select({ newsId: schema.newsTagLinks.newsId })
      .from(schema.newsTagLinks)
      .innerJoin(schema.newsTags, eq(schema.newsTags.id, schema.newsTagLinks.tagId))
      .where(and(eq(schema.newsTags.slug, slug), isNull(schema.newsTags.deletedAt)))
  }

  function listCondition(filters: {
    q?: string
    category?: string
    tag?: string
    featured?: boolean
    includeDeleted?: boolean
    publishedOnly?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.news.deletedAt),
      filters.publishedOnly === true ? lte(schema.news.publishedAt, new Date()) : undefined,
      filters.q === undefined ? undefined : ilike(schema.news.title, `%${filters.q}%`),
      filters.featured === undefined ? undefined : eq(schema.news.isFeatured, filters.featured),
      filters.category === undefined
        ? filters.publishedOnly === true
          ? inArray(schema.news.id, newsIdsWithCategory())
          : undefined
        : inArray(schema.news.id, categoryIdsForSlug(filters.category)),
      filters.tag === undefined ? undefined : inArray(schema.news.id, tagIdsForSlug(filters.tag)),
      filters.publishedOnly === true && filters.category !== undefined
        ? inArray(schema.news.id, newsIdsWithCategory())
        : undefined,
    )
  }

  return {
    list: async (filters: {
      q?: string
      category?: string
      tag?: string
      featured?: boolean
      includeDeleted?: boolean
      publishedOnly?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.news)
          .where(condition)
          .orderBy(desc(schema.news.publishedAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.news).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    documentsFor: async (newsIds: string[], publicOnly = false) => {
      if (newsIds.length === 0) return []
      return db
        .select({
          newsId: schema.newsDocuments.newsId,
          mediaId: schema.newsDocuments.mediaId,
          title: schema.newsDocuments.title,
          position: schema.newsDocuments.position,
          originalName: schema.media.originalName,
          mimeType: schema.media.mimeType,
          extension: schema.media.extension,
          sizeBytes: schema.media.sizeBytes,
        })
        .from(schema.newsDocuments)
        .innerJoin(schema.media, eq(schema.media.id, schema.newsDocuments.mediaId))
        .where(
          and(
            inArray(schema.newsDocuments.newsId, newsIds),
            publicOnly ? eq(schema.media.visibility, 'public') : undefined,
            publicOnly ? isNull(schema.media.deletedAt) : undefined,
          ),
        )
        .orderBy(asc(schema.newsDocuments.newsId), asc(schema.newsDocuments.position))
    },
    imagesFor: async (newsIds: string[], publicOnly = false) => {
      if (newsIds.length === 0) return []
      return db
        .select({
          id: schema.newsImages.id,
          newsId: schema.newsImages.newsId,
          mediaId: schema.newsImages.mediaId,
          originalName: schema.media.originalName,
          altText: schema.media.altText,
          caption: schema.media.caption,
          position: schema.newsImages.position,
          createdAt: schema.newsImages.createdAt,
          updatedAt: schema.newsImages.updatedAt,
        })
        .from(schema.newsImages)
        .innerJoin(schema.media, eq(schema.media.id, schema.newsImages.mediaId))
        .where(
          and(
            inArray(schema.newsImages.newsId, newsIds),
            publicOnly ? eq(schema.media.visibility, 'public') : undefined,
            publicOnly ? isNull(schema.media.deletedAt) : undefined,
          ),
        )
        .orderBy(asc(schema.newsImages.newsId), asc(schema.newsImages.position))
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.news).where(eq(schema.news.id, id)).limit(1)
      return row
    },
    findBySlug: async (slug: string, publishedOnly = false) => {
      const [row] = await db
        .select()
        .from(schema.news)
        .where(
          and(
            eq(schema.news.slug, slug),
            isNull(schema.news.deletedAt),
            publishedOnly ? lte(schema.news.publishedAt, new Date()) : undefined,
          ),
        )
        .limit(1)
      return row
    },
    create: async (
      values: typeof schema.news.$inferInsert,
      documents: DocumentInput[] = [],
      images: ImageInput[] = [],
    ) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.insert(schema.news).values(values).returning()
        if (row === undefined) return row
        if (documents.length > 0) {
          await tx.insert(schema.newsDocuments).values(documentRows(row.id, documents))
        }
        if (images.length > 0) {
          await tx.insert(schema.newsImages).values(imageRows(row.id, images))
        }
        return row
      })
    },
    update: async (
      id: string,
      patch: Partial<typeof schema.news.$inferInsert>,
      documents?: DocumentInput[],
      images?: ImageInput[],
    ) => {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .update(schema.news)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(schema.news.id, id))
          .returning()
        if (row === undefined) return row
        if (documents !== undefined) {
          await tx.delete(schema.newsDocuments).where(eq(schema.newsDocuments.newsId, id))
          if (documents.length > 0) {
            await tx.insert(schema.newsDocuments).values(documentRows(id, documents))
          }
        }
        if (images !== undefined) {
          await tx.delete(schema.newsImages).where(eq(schema.newsImages.newsId, id))
          if (images.length > 0) {
            await tx.insert(schema.newsImages).values(imageRows(id, images))
          }
        }
        return row
      })
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.news)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.news.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.news)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.news.id, id))
        .returning()
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.news.id })
        .from(schema.news)
        .where(
          and(
            eq(schema.news.slug, slug),
            isNull(schema.news.deletedAt),
            exceptId === undefined ? undefined : ne(schema.news.id, exceptId),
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
      return row.contentType !== 'news' || row.contentId !== contentId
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
    categoriesFor: async (newsIds: string[]) => {
      if (newsIds.length === 0) return []
      return db
        .select({
          newsId: schema.newsCategoryLinks.newsId,
          id: schema.newsCategories.id,
          name: schema.newsCategories.name,
          slug: schema.newsCategories.slug,
          description: schema.newsCategories.description,
          createdAt: schema.newsCategories.createdAt,
          updatedAt: schema.newsCategories.updatedAt,
        })
        .from(schema.newsCategoryLinks)
        .innerJoin(
          schema.newsCategories,
          eq(schema.newsCategories.id, schema.newsCategoryLinks.categoryId),
        )
        .where(
          and(
            inArray(schema.newsCategoryLinks.newsId, newsIds),
            isNull(schema.newsCategories.deletedAt),
          ),
        )
        .orderBy(schema.newsCategoryLinks.position, schema.newsCategories.name)
    },
    tagsFor: async (newsIds: string[]) => {
      if (newsIds.length === 0) return []
      return db
        .select({
          newsId: schema.newsTagLinks.newsId,
          id: schema.newsTags.id,
          name: schema.newsTags.name,
          slug: schema.newsTags.slug,
          createdAt: schema.newsTags.createdAt,
          updatedAt: schema.newsTags.updatedAt,
        })
        .from(schema.newsTagLinks)
        .innerJoin(schema.newsTags, eq(schema.newsTags.id, schema.newsTagLinks.tagId))
        .where(and(inArray(schema.newsTagLinks.newsId, newsIds), isNull(schema.newsTags.deletedAt)))
        .orderBy(schema.newsTags.name)
    },
    findCategoriesByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select({
          id: schema.newsCategories.id,
          name: schema.newsCategories.name,
          slug: schema.newsCategories.slug,
          description: schema.newsCategories.description,
          createdAt: schema.newsCategories.createdAt,
          updatedAt: schema.newsCategories.updatedAt,
        })
        .from(schema.newsCategories)
        .where(and(inArray(schema.newsCategories.id, ids), isNull(schema.newsCategories.deletedAt)))
    },
    findTagsByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select({
          id: schema.newsTags.id,
          name: schema.newsTags.name,
          slug: schema.newsTags.slug,
          createdAt: schema.newsTags.createdAt,
          updatedAt: schema.newsTags.updatedAt,
        })
        .from(schema.newsTags)
        .where(and(inArray(schema.newsTags.id, ids), isNull(schema.newsTags.deletedAt)))
    },
    replaceCategories: async (newsId: string, categoryIds: string[]) => {
      await db.delete(schema.newsCategoryLinks).where(eq(schema.newsCategoryLinks.newsId, newsId))
      if (categoryIds.length === 0) return
      await db
        .insert(schema.newsCategoryLinks)
        .values(categoryIds.map((categoryId, position) => ({ newsId, categoryId, position })))
    },
    replaceTags: async (newsId: string, tagIds: string[]) => {
      await db.delete(schema.newsTagLinks).where(eq(schema.newsTagLinks.newsId, newsId))
      if (tagIds.length === 0) return
      await db.insert(schema.newsTagLinks).values(tagIds.map((tagId) => ({ newsId, tagId })))
    },
    listCategories: async (filters: {
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition =
        filters.includeDeleted === true ? undefined : isNull(schema.newsCategories.deletedAt)
      const [rows, totals] = await Promise.all([
        db
          .select({
            id: schema.newsCategories.id,
            name: schema.newsCategories.name,
            slug: schema.newsCategories.slug,
            description: schema.newsCategories.description,
            createdAt: schema.newsCategories.createdAt,
            updatedAt: schema.newsCategories.updatedAt,
            newsCount: count(schema.news.id),
          })
          .from(schema.newsCategories)
          .leftJoin(
            schema.newsCategoryLinks,
            eq(schema.newsCategoryLinks.categoryId, schema.newsCategories.id),
          )
          .leftJoin(
            schema.news,
            and(eq(schema.news.id, schema.newsCategoryLinks.newsId), isNull(schema.news.deletedAt)),
          )
          .where(condition)
          .groupBy(
            schema.newsCategories.id,
            schema.newsCategories.name,
            schema.newsCategories.slug,
            schema.newsCategories.description,
            schema.newsCategories.createdAt,
            schema.newsCategories.updatedAt,
          )
          .orderBy(schema.newsCategories.name)
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.newsCategories).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findCategoryById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.newsCategories)
        .where(eq(schema.newsCategories.id, id))
        .limit(1)
      return row
    },
    findCategoryBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.newsCategories)
        .where(and(eq(schema.newsCategories.slug, slug), isNull(schema.newsCategories.deletedAt)))
        .limit(1)
      return row
    },
    categorySlugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.newsCategories.id })
        .from(schema.newsCategories)
        .where(
          and(
            eq(schema.newsCategories.slug, slug),
            isNull(schema.newsCategories.deletedAt),
            exceptId === undefined ? undefined : ne(schema.newsCategories.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    createCategory: async (values: typeof schema.newsCategories.$inferInsert) => {
      const [row] = await db.insert(schema.newsCategories).values(values).returning()
      return row
    },
    updateCategory: async (
      id: string,
      patch: Partial<typeof schema.newsCategories.$inferInsert>,
    ) => {
      const [row] = await db
        .update(schema.newsCategories)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.newsCategories.id, id))
        .returning()
      return row
    },
    softDeleteCategory: async (id: string) => {
      const [row] = await db
        .update(schema.newsCategories)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.newsCategories.id, id))
        .returning()
      return row
    },
    countNewsByCategory: async (categoryId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.newsCategoryLinks)
        .innerJoin(schema.news, eq(schema.news.id, schema.newsCategoryLinks.newsId))
        .where(
          and(eq(schema.newsCategoryLinks.categoryId, categoryId), isNull(schema.news.deletedAt)),
        )
      return row?.total ?? 0
    },
    listTags: async (filters: { includeDeleted?: boolean; offset: number; limit: number }) => {
      const condition =
        filters.includeDeleted === true ? undefined : isNull(schema.newsTags.deletedAt)
      const [rows, totals] = await Promise.all([
        db
          .select({
            id: schema.newsTags.id,
            name: schema.newsTags.name,
            slug: schema.newsTags.slug,
            createdAt: schema.newsTags.createdAt,
            updatedAt: schema.newsTags.updatedAt,
            newsCount: count(schema.news.id),
          })
          .from(schema.newsTags)
          .leftJoin(schema.newsTagLinks, eq(schema.newsTagLinks.tagId, schema.newsTags.id))
          .leftJoin(
            schema.news,
            and(eq(schema.news.id, schema.newsTagLinks.newsId), isNull(schema.news.deletedAt)),
          )
          .where(condition)
          .groupBy(
            schema.newsTags.id,
            schema.newsTags.name,
            schema.newsTags.slug,
            schema.newsTags.createdAt,
            schema.newsTags.updatedAt,
          )
          .orderBy(schema.newsTags.name)
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.newsTags).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findTagById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.newsTags)
        .where(eq(schema.newsTags.id, id))
        .limit(1)
      return row
    },
    tagSlugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.newsTags.id })
        .from(schema.newsTags)
        .where(
          and(
            eq(schema.newsTags.slug, slug),
            isNull(schema.newsTags.deletedAt),
            exceptId === undefined ? undefined : ne(schema.newsTags.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    createTag: async (values: typeof schema.newsTags.$inferInsert) => {
      const [row] = await db.insert(schema.newsTags).values(values).returning()
      return row
    },
    updateTag: async (id: string, patch: Partial<typeof schema.newsTags.$inferInsert>) => {
      const [row] = await db
        .update(schema.newsTags)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.newsTags.id, id))
        .returning()
      return row
    },
    softDeleteTag: async (id: string) => {
      const [row] = await db
        .update(schema.newsTags)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.newsTags.id, id))
        .returning()
      return row
    },
    countNewsByTag: async (tagId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.newsTagLinks)
        .innerJoin(schema.news, eq(schema.news.id, schema.newsTagLinks.newsId))
        .where(and(eq(schema.newsTagLinks.tagId, tagId), isNull(schema.news.deletedAt)))
      return row?.total ?? 0
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.news).where(eq(schema.news.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'news', contentId: id, url })
        }
        return row
      })
    },
  }
}
