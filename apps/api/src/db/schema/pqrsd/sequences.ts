import { bigint, integer, pgTable } from 'drizzle-orm/pg-core'
import { timestamps } from '../common.js'

export const pqrsdSequences = pgTable('pqrsd_sequences', {
  year: integer('year').primaryKey(),
  lastValue: bigint('last_value', { mode: 'number' }).notNull().default(0),
  ...timestamps(),
})
