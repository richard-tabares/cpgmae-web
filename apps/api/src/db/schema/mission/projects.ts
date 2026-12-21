import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const projects = pgTable(
  'projects',
  {
    id: primaryId(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    descriptionHtml: text('description_html'),
    descriptionText: text('description_text'),
    status: text('status').notNull(),
    year: integer('year').notNull(),
    startDate: date('start_date'),
    endDate: date('end_date'),
    budget: numeric('budget', { precision: 18, scale: 2 }),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('projects_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('projects_status_idx').on(table.status),
    index('projects_year_idx').on(table.year),
    check('projects_year_range', sql`${table.year} between 1900 and 2100`),
  ],
)
