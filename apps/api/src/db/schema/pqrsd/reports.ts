import { jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'

export const pqrsdReports = pgTable(
  'pqrsd_reports',
  {
    id: primaryId(),
    period: text('period').notNull(),
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
    totals: jsonb('totals').notNull(),
    ...timestamps(),
  },
  (table) => [uniqueIndex('pqrsd_reports_period_idx').on(table.period)],
)
