import { index, integer, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core'
import { timestamps } from '../common.js'
import { media } from './media.js'
import { news } from './news.js'
import { pages } from './pages.js'

export const pageDocuments = pgTable(
  'page_documents',
  {
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.pageId, table.mediaId] }),
    index('page_documents_page_position_idx').on(table.pageId, table.position),
    index('page_documents_media_id_idx').on(table.mediaId),
  ],
)

export const newsDocuments = pgTable(
  'news_documents',
  {
    newsId: uuid('news_id')
      .notNull()
      .references(() => news.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.newsId, table.mediaId] }),
    index('news_documents_news_position_idx').on(table.newsId, table.position),
    index('news_documents_media_id_idx').on(table.mediaId),
  ],
)
