import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from './media.js'

export const events = pgTable(
  'events',
  {
    id: primaryId(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    descriptionHtml: text('description_html'),
    descriptionText: text('description_text'),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }),
    allDay: boolean('all_day').notNull().default(false),
    location: text('location'),
    virtualUrl: text('virtual_url'),
    coverMediaId: uuid('cover_media_id').references(() => media.id, { onDelete: 'restrict' }),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('events_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('events_start_at_idx').on(table.startAt),
    check(
      'events_end_after_start',
      sql`${table.endAt} is null or ${table.endAt} >= ${table.startAt}`,
    ),
  ],
)
