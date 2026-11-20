import { sql } from 'drizzle-orm'
import { check, date, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const plans = pgTable(
  'plans',
  {
    id: primaryId(),
    type: text('type').notNull(),
    name: text('name').notNull(),
    period: text('period').notNull(),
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
    check(
      'plans_type_allowed',
      sql`${table.type} in ('plan_accion', 'plan_desarrollo', 'plan_anticorrupcion', 'otro')`,
    ),
  ],
)
