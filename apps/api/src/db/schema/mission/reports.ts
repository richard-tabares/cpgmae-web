import { sql } from 'drizzle-orm'
import { check, date, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const reports = pgTable(
  'reports',
  {
    id: primaryId(),
    type: text('type').notNull(),
    title: text('title').notNull(),
    period: text('period'),
    year: integer('year').notNull(),
    publicationDate: date('publication_date').notNull(),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('reports_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('reports_publication_date_idx').on(table.publicationDate),
    index('reports_year_idx').on(table.year),
    check('reports_year_range', sql`${table.year} between 1900 and 2100`),
    check(
      'reports_type_allowed',
      sql`${table.type} in ('informe_gestion', 'rendicion_cuentas', 'informe_anual', 'otro')`,
    ),
  ],
)
