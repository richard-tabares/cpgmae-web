import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'
import { users } from '../users.js'
import { pqrsdRequests } from './requests.js'

export const pqrsdStatusHistory = pgTable(
  'pqrsd_status_history',
  {
    id: primaryId(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => pqrsdRequests.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    reason: text('reason'),
    ...timestamps(),
  },
  (table) => [
    index('pqrsd_status_history_request_created_at_idx').on(table.requestId, table.createdAt),
  ],
)

export const pqrsdAssignments = pgTable(
  'pqrsd_assignments',
  {
    id: primaryId(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => pqrsdRequests.id, { onDelete: 'cascade' }),
    assignedTo: uuid('assigned_to')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    assignedBy: uuid('assigned_by').references(() => users.id, { onDelete: 'set null' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
    dueAt: timestamp('due_at', { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    index('pqrsd_assignments_request_id_idx').on(table.requestId),
    index('pqrsd_assignments_assigned_to_idx').on(table.assignedTo),
  ],
)
