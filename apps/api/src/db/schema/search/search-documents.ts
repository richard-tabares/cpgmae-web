import { sql } from 'drizzle-orm'
import {
  customType,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'

const tsvector = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'tsvector'
  },
})

export const searchDocuments = pgTable(
  'search_documents',
  {
    id: primaryId(),
    contentType: text('content_type').notNull(),
    contentId: uuid('content_id').notNull(),
    title: text('title').notNull(),
    summary: text('summary'),
    bodyText: text('body_text').notNull(),
    url: text('url').notNull(),
    sectionCode: text('section_code'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    category: text('category'),
    tags: text('tags').array(),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(body_text, ''))`,
    ),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('search_documents_content_idx').on(table.contentType, table.contentId),
    index('search_documents_type_idx').on(table.contentType),
    index('search_documents_section_idx').on(table.sectionCode),
    index('search_documents_published_at_idx').on(table.publishedAt),
    index('search_documents_category_idx').on(table.category),
  ],
)
