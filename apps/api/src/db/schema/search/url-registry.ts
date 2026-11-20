import { sql } from 'drizzle-orm'
import { check, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'

export const urlRegistry = pgTable(
  'url_registry',
  {
    id: primaryId(),
    url: text('url').notNull(),
    contentType: text('content_type').notNull(),
    contentId: uuid('content_id'),
    kind: text('kind').notNull().default('content'),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('url_registry_url_idx').on(table.url),
    index('url_registry_content_idx').on(table.contentType, table.contentId),
    index('url_registry_kind_idx').on(table.kind),
    check('url_registry_kind_allowed', sql`${table.kind} in ('content', 'redirect')`),
  ],
)
