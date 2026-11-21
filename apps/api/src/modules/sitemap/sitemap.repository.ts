import { isNull, lte, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export function createSitemapRepository(db: NodePgDatabase<typeof schema>) {
  return {
    listPublished: async () => {
      return db
        .select({
          loc: schema.searchDocuments.url,
          updatedAt: schema.searchDocuments.updatedAt,
        })
        .from(schema.searchDocuments)
        .where(
          or(
            isNull(schema.searchDocuments.publishedAt),
            lte(schema.searchDocuments.publishedAt, new Date()),
          ),
        )
    },
  }
}

export type SitemapRepository = ReturnType<typeof createSitemapRepository>
