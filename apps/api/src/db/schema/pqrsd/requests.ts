import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'
import { users } from '../users.js'

export const pqrsdRequests = pgTable(
  'pqrsd_requests',
  {
    id: primaryId(),
    radicado: text('radicado').notNull(),
    consultCode: text('consult_code').notNull(),
    type: text('type').notNull(),
    isAnonymous: boolean('is_anonymous').notNull().default(false),
    requesterName: text('requester_name'),
    requesterDocumentType: text('requester_document_type'),
    requesterDocumentNumber: text('requester_document_number'),
    requesterEmail: text('requester_email'),
    requesterPhone: text('requester_phone'),
    requesterAddress: text('requester_address'),
    responseChannel: text('response_channel'),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    status: text('status').notNull().default('radicada'),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    extendedDueAt: timestamp('extended_due_at', { withTimezone: true }),
    extensionReason: text('extension_reason'),
    extensionCount: integer('extension_count').notNull().default(0),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    assignedTo: uuid('assigned_to').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('pqrsd_requests_radicado_idx').on(table.radicado),
    uniqueIndex('pqrsd_requests_consult_code_idx').on(table.consultCode),
    index('pqrsd_requests_status_due_at_idx').on(table.status, table.dueAt),
    index('pqrsd_requests_assigned_to_idx').on(table.assignedTo),
    index('pqrsd_requests_received_at_idx').on(table.receivedAt),
    check(
      'pqrsd_requests_type_allowed',
      sql`${table.type} in ('peticion', 'queja', 'reclamo', 'solicitud_informacion', 'denuncia', 'sugerencia')`,
    ),
    check(
      'pqrsd_requests_status_allowed',
      sql`${table.status} in ('radicada', 'asignada', 'en_tramite', 'respondida', 'cerrada', 'vencida')`,
    ),
    check(
      'pqrsd_requests_closed_at',
      sql`${table.status} <> 'cerrada' or ${table.closedAt} is not null`,
    ),
    check('pqrsd_requests_extension_count', sql`${table.extensionCount} between 0 and 1`),
  ],
)
