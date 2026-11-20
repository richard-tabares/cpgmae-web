import { sql } from 'drizzle-orm'
import { check, index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'
import { users } from '../users.js'
import { pqrsdRequests } from './requests.js'

export const pqrsdMessages = pgTable(
  'pqrsd_messages',
  {
    id: primaryId(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => pqrsdRequests.id, { onDelete: 'cascade' }),
    direction: text('direction').notNull(),
    authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    authorName: text('author_name'),
    body: text('body').notNull(),
    ...timestamps(),
  },
  (table) => [
    index('pqrsd_messages_request_created_at_idx').on(table.requestId, table.createdAt),
    check('pqrsd_messages_direction_allowed', sql`${table.direction} in ('inbound', 'outbound')`),
  ],
)
