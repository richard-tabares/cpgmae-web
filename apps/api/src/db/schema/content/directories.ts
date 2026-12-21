import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const directoryEntries = pgTable(
  'directory_entries',
  {
    id: primaryId(),
    dependency: text('dependency').notNull(),
    name: text('name').notNull(),
    address: text('address'),
    phone: text('phone').notNull(),
    email: text('email').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    check('directory_entries_position_non_negative', sql`${table.position} >= 0`),
    index('directory_entries_position_idx').on(table.position),
    index('directory_entries_deleted_position_idx').on(table.deletedAt, table.position),
    index('directory_entries_dependency_idx').on(table.dependency),
  ],
)
