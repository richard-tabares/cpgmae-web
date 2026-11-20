import { sql } from 'drizzle-orm'
import { check, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const redirects = pgTable(
  'redirects',
  {
    id: primaryId(),
    fromPath: text('from_path').notNull(),
    toPath: text('to_path').notNull(),
    statusCode: integer('status_code').notNull().default(301),
    reason: text('reason'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('redirects_from_path_idx')
      .on(table.fromPath)
      .where(sql`${table.deletedAt} is null`),
    check('redirects_status_code_allowed', sql`${table.statusCode} in (301, 302, 308)`),
  ],
)
