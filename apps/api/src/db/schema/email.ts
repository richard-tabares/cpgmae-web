import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from './common.js'

export const emailDeliveries = pgTable(
  'email_deliveries',
  {
    id: primaryId(),
    dedupeKey: text('dedupe_key').notNull().unique(),
    recipient: text('recipient').notNull(),
    template: text('template').notNull(),
    subject: text('subject').notNull(),
    status: text('status').notNull(),
    providerId: text('provider_id'),
    error: text('error'),
    attempts: integer('attempts').notNull().default(0),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    check(
      'email_deliveries_status_allowed',
      sql`${table.status} in ('queued', 'sent', 'failed', 'logged')`,
    ),
    index('email_deliveries_status_idx').on(table.status),
    index('email_deliveries_template_idx').on(table.template),
    index('email_deliveries_created_at_idx').on(table.createdAt),
  ],
)
