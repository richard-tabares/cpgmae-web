import { sql } from 'drizzle-orm'
import { index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from './media.js'

export const galleries = pgTable(
  'galleries',
  {
    id: primaryId(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    coverMediaId: uuid('cover_media_id').references(() => media.id, { onDelete: 'restrict' }),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('galleries_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('galleries_deleted_at_idx').on(table.deletedAt),
  ],
)

export const galleryItems = pgTable(
  'gallery_items',
  {
    id: primaryId(),
    galleryId: uuid('gallery_id')
      .notNull()
      .references(() => galleries.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    altText: text('alt_text'),
    caption: text('caption'),
    credit: text('credit'),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [index('gallery_items_gallery_position_idx').on(table.galleryId, table.position)],
)
