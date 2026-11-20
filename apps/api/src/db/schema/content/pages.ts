import { sql } from 'drizzle-orm'
import { index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const pages = pgTable(
  'pages',
  {
    id: primaryId(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    section: text('section').notNull(),
    excerpt: text('excerpt'),
    bodyHtml: text('body_html').notNull(),
    bodyText: text('body_text').notNull(),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('pages_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('pages_section_idx').on(table.section),
    index('pages_published_at_idx').on(table.publishedAt),
    index('pages_deleted_at_idx').on(table.deletedAt),
  ],
)
