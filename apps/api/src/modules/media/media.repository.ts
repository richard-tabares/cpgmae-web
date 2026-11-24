import { and, count, desc, eq, ilike, isNull } from 'drizzle-orm'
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
          : ilike(schema.media.originalName, `%${filters.q}%`),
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
      const [row] = await db
        .select()
        .from(schema.media)
        .where(eq(schema.media.id, id))
        .limit(1)
      return row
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
    countDocumentReferences: async (mediaId: string) => {
      const [documents, versions] = await Promise.all([
        db
          .select({ total: count() })
          .from(schema.documents)
          .where(eq(schema.documents.mediaId, mediaId)),
        db
          .select({ total: count() })
          .from(schema.documentVersions)
          .where(eq(schema.documentVersions.mediaId, mediaId)),
      ])
      return (documents[0]?.total ?? 0) + (versions[0]?.total ?? 0)
    },
  }
}
