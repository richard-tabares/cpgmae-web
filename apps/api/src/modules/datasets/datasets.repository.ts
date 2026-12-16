import { and, asc, count, desc, eq, gte, ilike, isNull, lte, ne, or, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createDatasetsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    format?: string
    year?: number
    includeDeleted?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.datasets.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.datasets.name, `%${filters.q}%`),
            ilike(schema.datasets.description, `%${filters.q}%`),
            ilike(schema.datasets.license, `%${filters.q}%`),
          ),
      filters.format === undefined
        ? undefined
        : sql`${schema.datasets.formats} @> ARRAY[${filters.format}]::text[]`,
      filters.year === undefined
        ? undefined
        : and(
            gte(schema.datasets.publicationDate, `${filters.year}-01-01`),
            lte(schema.datasets.publicationDate, `${filters.year}-12-31`),
          ),
    )
  }

  const resourceSelection = {
    id: schema.datasetResources.id,
    datasetId: schema.datasetResources.datasetId,
    name: schema.datasetResources.name,
    format: schema.datasetResources.format,
    mediaId: schema.datasetResources.mediaId,
    url: schema.datasetResources.url,
    createdAt: schema.datasetResources.createdAt,
    updatedAt: schema.datasetResources.updatedAt,
    mediaOriginalName: schema.media.originalName,
    mediaMimeType: schema.media.mimeType,
    mediaSizeBytes: schema.media.sizeBytes,
  }

  return {
    list: async (filters: {
      q?: string
      format?: string
      year?: number
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.datasets)
          .where(condition)
          .orderBy(desc(schema.datasets.publicationDate), desc(schema.datasets.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.datasets).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.datasets)
        .where(eq(schema.datasets.id, id))
        .limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.datasets)
        .where(and(eq(schema.datasets.slug, slug), isNull(schema.datasets.deletedAt)))
        .limit(1)
      return row
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.datasets.id })
        .from(schema.datasets)
        .where(
          and(
            eq(schema.datasets.slug, slug),
            isNull(schema.datasets.deletedAt),
            exceptId === undefined ? undefined : ne(schema.datasets.id, exceptId),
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
      return row.contentType !== 'dataset' || row.contentId !== contentId
    },
    create: async (values: typeof schema.datasets.$inferInsert) => {
      const [row] = await db.insert(schema.datasets).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.datasets.$inferInsert>) => {
      const [row] = await db
        .update(schema.datasets)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.datasets.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.datasets)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.datasets.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.datasets)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.datasets.id, id))
        .returning()
      return row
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
    resourcesFor: async (datasetId: string) =>
      db
        .select(resourceSelection)
        .from(schema.datasetResources)
        .leftJoin(schema.media, eq(schema.media.id, schema.datasetResources.mediaId))
        .where(
          and(
            eq(schema.datasetResources.datasetId, datasetId),
            isNull(schema.datasetResources.deletedAt),
          ),
        )
        .orderBy(asc(schema.datasetResources.name), asc(schema.datasetResources.createdAt)),
    findResourceById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.datasetResources)
        .where(eq(schema.datasetResources.id, id))
        .limit(1)
      return row
    },
    createResource: async (values: typeof schema.datasetResources.$inferInsert) => {
      const [row] = await db.insert(schema.datasetResources).values(values).returning()
      return row
    },
    updateResource: async (
      id: string,
      patch: Partial<typeof schema.datasetResources.$inferInsert>,
    ) => {
      const [row] = await db
        .update(schema.datasetResources)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.datasetResources.id, id))
        .returning()
      return row
    },
    softDeleteResource: async (id: string) => {
      const [row] = await db
        .update(schema.datasetResources)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.datasetResources.id, id))
        .returning()
      return row
    },
    resourceWithMedia: async (id: string) => {
      const [row] = await db
        .select(resourceSelection)
        .from(schema.datasetResources)
        .leftJoin(schema.media, eq(schema.media.id, schema.datasetResources.mediaId))
        .where(and(eq(schema.datasetResources.id, id), isNull(schema.datasetResources.deletedAt)))
        .limit(1)
      return row
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.datasets).where(eq(schema.datasets.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'dataset', contentId: id, url, })
        }
        return row
      })
    },
  }
}
