import { sql } from 'drizzle-orm'
import { check, date, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const plans = pgTable(
  'plans',
  {
    id: primaryId(),
    type: text('type').notNull(),
    name: text('name').notNull(),
    period: text('period').notNull(),
    year: integer('year').notNull(),
    validityStart: date('validity_start'),
    validityEnd: date('validity_end'),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('plans_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('plans_period_idx').on(table.period),
    index('plans_year_idx').on(table.year),
    check('plans_year_range', sql`${table.year} between 1900 and 2100`),
    check(
      'plans_type_allowed',
      sql`${table.type} in ('plan_accion', 'plan_desarrollo', 'plan_anticorrupcion', 'otro')`,
    ),
  ],
)
