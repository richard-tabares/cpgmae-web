import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from './media.js'

export const news = pgTable(
  'news',
  {
    id: primaryId(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    excerpt: text('excerpt'),
    bodyHtml: text('body_html').notNull(),
    bodyText: text('body_text').notNull(),
    coverMediaId: uuid('cover_media_id').references(() => media.id, { onDelete: 'restrict' }),
    author: text('author'),
    source: text('source'),
    isFeatured: boolean('is_featured').notNull().default(false),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('news_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('news_published_at_idx').on(table.publishedAt),
    index('news_featured_idx').on(table.isFeatured),
    index('news_deleted_at_idx').on(table.deletedAt),
  ],
)

export const newsImages = pgTable(
  'news_images',
  {
    id: primaryId(),
    newsId: uuid('news_id')
      .notNull()
      .references(() => news.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('news_images_news_media_idx').on(table.newsId, table.mediaId),
    index('news_images_news_position_idx').on(table.newsId, table.position),
    check('news_images_position_non_negative', sql`${table.position} >= 0`),
  ],
)

export const newsCategories = pgTable(
  'news_categories',
  {
    id: primaryId(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('news_categories_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('news_categories_name_idx').on(table.name),
  ],
)

export const newsTags = pgTable(
  'news_tags',
  {
    id: primaryId(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('news_tags_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('news_tags_name_idx').on(table.name),
  ],
)

export const newsCategoryLinks = pgTable(
  'news_category_links',
  {
    newsId: uuid('news_id')
      .notNull()
      .references(() => news.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => newsCategories.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.newsId, table.categoryId] }),
    index('news_category_links_category_id_idx').on(table.categoryId),
  ],
)

export const newsTagLinks = pgTable(
  'news_tag_links',
  {
    newsId: uuid('news_id')
      .notNull()
      .references(() => news.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => newsTags.id, { onDelete: 'cascade' }),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.newsId, table.tagId] }),
    index('news_tag_links_tag_id_idx').on(table.tagId),
  ],
)
