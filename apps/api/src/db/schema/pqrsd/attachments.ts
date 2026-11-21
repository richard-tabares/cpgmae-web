import { sql } from 'drizzle-orm'
import { check, index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'
import { media } from '../content/media.js'
import { pqrsdMessages } from './messages.js'
import { pqrsdRequests } from './requests.js'

export const pqrsdAttachments = pgTable(
  'pqrsd_attachments',
  {
    id: primaryId(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => pqrsdRequests.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id').references(() => pqrsdMessages.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    visibility: text('visibility').notNull().default('public'),
    ...timestamps(),
  },
  (table) => [
    index('pqrsd_attachments_request_id_idx').on(table.requestId),
    index('pqrsd_attachments_message_id_idx').on(table.messageId),
    check(
      'pqrsd_attachments_visibility_allowed',
      sql`${table.visibility} in ('public', 'internal')`,
    ),
  ],
)
