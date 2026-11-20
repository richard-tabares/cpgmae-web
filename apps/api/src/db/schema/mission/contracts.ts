import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const contracts = pgTable(
  'contracts',
  {
    id: primaryId(),
    contractType: text('contract_type').notNull(),
    number: text('number').notNull(),
    object: text('object').notNull(),
    contractor: text('contractor').notNull(),
    contractorDocument: text('contractor_document'),
    value: numeric('value', { precision: 18, scale: 2 }).notNull(),
    modality: text('modality'),
    startDate: date('start_date'),
    endDate: date('end_date'),
    status: text('status').notNull(),
    secopUrl: text('secop_url'),
    slug: text('slug').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('contracts_number_idx')
      .on(table.number)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex('contracts_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('contracts_status_idx').on(table.status),
    check('contracts_type_allowed', sql`${table.contractType} in ('contrato', 'convenio')`),
    check('contracts_value_not_negative', sql`${table.value} >= 0`),
    check(
      'contracts_status_allowed',
      sql`${table.status} in ('celebrado', 'en_ejecucion', 'terminado', 'liquidado', 'otro')`,
    ),
  ],
)

export const contractDocuments = pgTable(
  'contract_documents',
  {
    id: primaryId(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => contracts.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    documentType: text('document_type'),
    title: text('title'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [index('contract_documents_contract_id_idx').on(table.contractId)],
)
