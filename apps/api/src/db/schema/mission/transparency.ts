import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, timestamps } from '../common.js'

export const transparencySections = pgTable(
  'transparency_sections',
  {
    id: primaryId(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    position: integer('position').notNull(),
    isMandatory: boolean('is_mandatory').notNull().default(true),
    legalBasis: text('legal_basis'),
    notApplicable: boolean('not_applicable').notNull().default(false),
    justification: text('justification'),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('transparency_sections_code_idx').on(table.code),
    uniqueIndex('transparency_sections_position_idx').on(table.position),
    check('transparency_sections_position_range', sql`${table.position} between 1 and 10`),
    check(
      'transparency_sections_not_applicable_justification',
      sql`${table.notApplicable} = false or ${table.justification} is not null`,
    ),
  ],
)

export const transparencyItems = pgTable(
  'transparency_items',
  {
    id: primaryId(),
    sectionId: uuid('section_id')
      .notNull()
      .references(() => transparencySections.id, { onDelete: 'restrict' }),
    contentType: text('content_type').notNull(),
    contentId: uuid('content_id').notNull(),
    position: integer('position').notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('transparency_items_section_content_idx').on(
      table.sectionId,
      table.contentType,
      table.contentId,
    ),
    index('transparency_items_content_idx').on(table.contentType, table.contentId),
    index('transparency_items_section_id_idx').on(table.sectionId),
  ],
)
