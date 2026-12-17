import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const budgets = pgTable(
  'budgets',
  {
    id: primaryId(),
    year: integer('year').notNull(),
    approvedTotal: numeric('approved_total', { precision: 18, scale: 2 }),
    executedTotal: numeric('executed_total', { precision: 18, scale: 2 }),
    notes: text('notes'),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('budgets_year_idx')
      .on(table.year)
      .where(sql`${table.deletedAt} is null`),
    check('budgets_year_range', sql`${table.year} between 1900 and 2100`),
  ],
)

export const budgetItems = pgTable(
  'budget_items',
  {
    id: primaryId(),
    budgetId: uuid('budget_id')
      .notNull()
      .references(() => budgets.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    category: text('category').notNull(),
    assignedAmount: numeric('assigned_amount', { precision: 18, scale: 2 }).notNull().default('0'),
    executedAmount: numeric('executed_amount', { precision: 18, scale: 2 }).notNull().default('0'),
    position: integer('position').notNull().default(0),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('budget_items_budget_code_idx')
      .on(table.budgetId, table.code)
      .where(sql`${table.deletedAt} is null`),
    index('budget_items_budget_id_idx').on(table.budgetId),
    check('budget_items_category_allowed', sql`${table.category} in ('ingreso', 'gasto')`),
  ],
)
