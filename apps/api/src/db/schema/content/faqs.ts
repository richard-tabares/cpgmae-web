import { index, integer, pgTable, text } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const faqs = pgTable(
  'faqs',
  {
    id: primaryId(),
    question: text('question').notNull(),
    answerHtml: text('answer_html').notNull(),
    answerText: text('answer_text').notNull(),
    category: text('category').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [index('faqs_category_position_idx').on(table.category, table.position)],
)
