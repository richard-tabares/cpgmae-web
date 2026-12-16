import { and, count, desc, eq, ilike, inArray, isNull, ne } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createDocumentsRepository(db: NodePgDatabase<typeof schema>) {
  return {
    list: async (filters: {
      q?: string
      documentType?: string
      sectionCode?: string
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = and(
        filters.includeDeleted === true ? undefined : isNull(schema.documents.deletedAt),
        filters.q === undefined ? undefined : ilike(schema.documents.title, `%${filters.q}%`),
        filters.documentType === undefined
          ? undefined
          : eq(schema.documents.documentType, filters.documentType),
        filters.sectionCode === undefined
          ? undefined
          : inArray(
              schema.documents.id,
              db
                .select({ id: schema.transparencyItems.contentId })
                .from(schema.transparencyItems)
                .innerJoin(
                  schema.transparencySections,
                  eq(schema.transparencySections.id, schema.transparencyItems.sectionId),
                )
                .where(
                  and(
                    eq(schema.transparencyItems.contentType, 'document'),
                    eq(schema.transparencySections.code, filters.sectionCode),
                  ),
                ),
            ),
      )

      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.documents)
          .where(condition)
          .orderBy(desc(schema.documents.publicationDate))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.documents).where(condition),
      ])

      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.documents)
        .where(eq(schema.documents.id, id))
        .limit(1)
      return row
    },
    findBySlug: async (slug: string) => {
      const [row] = await db
        .select()
        .from(schema.documents)
        .where(and(eq(schema.documents.slug, slug), isNull(schema.documents.deletedAt)))
        .limit(1)
      return row
    },
    create: async (values: typeof schema.documents.$inferInsert) => {
      const [row] = await db.insert(schema.documents).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.documents.$inferInsert>) => {
      const [row] = await db
        .update(schema.documents)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.documents.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.documents)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.documents.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.documents)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.documents.id, id))
        .returning()
      return row
    },
    createVersion: async (values: typeof schema.documentVersions.$inferInsert) => {
      const [row] = await db.insert(schema.documentVersions).values(values).returning()
      return row
    },
    findVersions: async (documentId: string) => {
      return db
        .select()
        .from(schema.documentVersions)
        .where(eq(schema.documentVersions.documentId, documentId))
        .orderBy(desc(schema.documentVersions.version))
    },
    findVersion: async (documentId: string, version: number) => {
      const [row] = await db
        .select()
        .from(schema.documentVersions)
        .where(
          and(
            eq(schema.documentVersions.documentId, documentId),
            eq(schema.documentVersions.version, version),
          ),
        )
        .limit(1)
      return row
    },
    findSectionsByCodes: async (codes: string[]) => {
      if (codes.length === 0) return []
      return db
        .select({ id: schema.transparencySections.id, code: schema.transparencySections.code })
        .from(schema.transparencySections)
        .where(inArray(schema.transparencySections.code, codes))
    },
    replaceSections: async (documentId: string, sectionIds: string[]) => {
      await db
        .delete(schema.transparencyItems)
        .where(
          and(
            eq(schema.transparencyItems.contentType, 'document'),
            eq(schema.transparencyItems.contentId, documentId),
          ),
        )

      if (sectionIds.length === 0) return

      await db.insert(schema.transparencyItems).values(
        sectionIds.map((sectionId, index) => ({
          sectionId,
          contentType: 'document',
          contentId: documentId,
          position: index,
        })),
      )
    },
    sectionCodesFor: async (documentIds: string[]) => {
      if (documentIds.length === 0) return []
      return db
        .select({
          documentId: schema.transparencyItems.contentId,
          code: schema.transparencySections.code,
        })
        .from(schema.transparencyItems)
        .innerJoin(
          schema.transparencySections,
          eq(schema.transparencySections.id, schema.transparencyItems.sectionId),
        )
        .where(
          and(
            eq(schema.transparencyItems.contentType, 'document'),
            inArray(schema.transparencyItems.contentId, documentIds),
          ),
        )
        .orderBy(schema.transparencyItems.position)
    },
    slugExists: async (slug: string, exceptId?: string) => {
      const condition = and(
        eq(schema.documents.slug, slug),
        isNull(schema.documents.deletedAt),
        exceptId === undefined ? undefined : ne(schema.documents.id, exceptId),
      )
      const [row] = await db
        .select({ id: schema.documents.id })
        .from(schema.documents)
        .where(condition)
        .limit(1)
      return row !== undefined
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
        await tx.delete(schema.documentVersions).where(eq(schema.documentVersions.documentId, id))
        const [row] = await tx.delete(schema.documents).where(eq(schema.documents.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'document', contentId: id, url, })
        }
        return row
      })
    },
  }
}
