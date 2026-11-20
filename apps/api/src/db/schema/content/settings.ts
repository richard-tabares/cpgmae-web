import { sql } from 'drizzle-orm'
import { check, index, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const settings = pgTable(
  'settings',
  {
    id: primaryId(),
    key: text('key').notNull(),
    value: jsonb('value').notNull(),
    scope: text('scope').notNull().default('public'),
    description: text('description'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('settings_key_idx')
      .on(table.key)
      .where(sql`${table.deletedAt} is null`),
    index('settings_scope_idx').on(table.scope),
    check('settings_scope_allowed', sql`${table.scope} in ('public', 'private')`),
  ],
)
