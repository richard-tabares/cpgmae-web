import { and, count, desc, eq, gte, ilike, isNull, lte, ne, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createContractsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: {
    q?: string
    contractType?: string
    status?: string
    dateFrom?: string
    dateTo?: string
    includeDeleted?: boolean
  }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.contracts.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.contracts.object, `%${filters.q}%`),
            ilike(schema.contracts.number, `%${filters.q}%`),
            ilike(schema.contracts.contractor, `%${filters.q}%`),
          ),
      filters.contractType === undefined
        ? undefined
        : eq(schema.contracts.contractType, filters.contractType),
      filters.status === undefined ? undefined : eq(schema.contracts.status, filters.status),
      filters.dateFrom === undefined
        ? undefined
        : gte(schema.contracts.startDate, filters.dateFrom),
      filters.dateTo === undefined ? undefined : lte(schema.contracts.startDate, filters.dateTo),
    )
  }

  return {
    list: async (filters: {
      q?: string
      contractType?: string
      status?: string
      dateFrom?: string
      dateTo?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.contracts)
          .where(condition)
          .orderBy(desc(schema.contracts.startDate), desc(schema.contracts.createdAt))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.contracts).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.contracts)
        .where(eq(schema.contracts.id, id))
        .limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.contracts)
        .where(and(eq(schema.contracts.slug, slug), isNull(schema.contracts.deletedAt)))
        .limit(1)
      return row
    },
    numberExists: async (number: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.contracts.id })
        .from(schema.contracts)
        .where(
          and(
            eq(schema.contracts.number, number),
            exceptId === undefined ? undefined : ne(schema.contracts.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.contracts.id })
        .from(schema.contracts)
        .where(
          and(
            eq(schema.contracts.slug, slug),
            isNull(schema.contracts.deletedAt),
            exceptId === undefined ? undefined : ne(schema.contracts.id, exceptId),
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
      return row.contentType !== 'contract' || row.contentId !== contentId
    },
    create: async (values: typeof schema.contracts.$inferInsert) => {
      const [row] = await db.insert(schema.contracts).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.contracts.$inferInsert>) => {
      const [row] = await db
        .update(schema.contracts)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.contracts.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.contracts)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.contracts.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.contracts)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.contracts.id, id))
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
    documentsFor: async (contractId: string) => {
      return db
        .select({
          id: schema.contractDocuments.id,
          contractId: schema.contractDocuments.contractId,
          mediaId: schema.contractDocuments.mediaId,
          documentType: schema.contractDocuments.documentType,
          title: schema.contractDocuments.title,
          createdAt: schema.contractDocuments.createdAt,
          updatedAt: schema.contractDocuments.updatedAt,
          mediaOriginalName: schema.media.originalName,
          mediaMimeType: schema.media.mimeType,
          mediaSizeBytes: schema.media.sizeBytes,
        })
        .from(schema.contractDocuments)
        .innerJoin(schema.media, eq(schema.media.id, schema.contractDocuments.mediaId))
        .where(
          and(
            eq(schema.contractDocuments.contractId, contractId),
            isNull(schema.contractDocuments.deletedAt),
          ),
        )
        .orderBy(desc(schema.contractDocuments.createdAt))
    },
    findDocumentById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.contractDocuments)
        .where(eq(schema.contractDocuments.id, id))
        .limit(1)
      return row
    },
    createDocument: async (values: typeof schema.contractDocuments.$inferInsert) => {
      const [row] = await db.insert(schema.contractDocuments).values(values).returning()
      return row
    },
    softDeleteDocument: async (id: string) => {
      const [row] = await db
        .update(schema.contractDocuments)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.contractDocuments.id, id))
        .returning()
      return row
    },
    documentWithMedia: async (id: string) => {
      const [row] = await db
        .select({
          id: schema.contractDocuments.id,
          contractId: schema.contractDocuments.contractId,
          mediaId: schema.contractDocuments.mediaId,
          documentType: schema.contractDocuments.documentType,
          title: schema.contractDocuments.title,
          createdAt: schema.contractDocuments.createdAt,
          updatedAt: schema.contractDocuments.updatedAt,
          mediaOriginalName: schema.media.originalName,
          mediaMimeType: schema.media.mimeType,
          mediaSizeBytes: schema.media.sizeBytes,
        })
        .from(schema.contractDocuments)
        .innerJoin(schema.media, eq(schema.media.id, schema.contractDocuments.mediaId))
        .where(and(eq(schema.contractDocuments.id, id), isNull(schema.contractDocuments.deletedAt)))
        .limit(1)
      return row
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.contracts).where(eq(schema.contracts.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'contract', contentId: id, url, })
        }
        return row
      })
    },
  }
}
