import { sql } from 'drizzle-orm'
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from './media.js'

export const documents = pgTable(
  'documents',
  {
    id: primaryId(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    description: text('description').notNull(),
    documentType: text('document_type').notNull(),
    publicationDate: date('publication_date').notNull(),
    source: text('source'),
    author: text('author'),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    checksumSha256: text('checksum_sha256').notNull(),
    currentVersion: integer('current_version').notNull().default(1),
    accessibilityChecked: boolean('accessibility_checked').notNull().default(false),
    accessibilityNotes: text('accessibility_notes'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('documents_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('documents_publication_date_idx').on(table.publicationDate),
    index('documents_document_type_idx').on(table.documentType),
    index('documents_deleted_at_idx').on(table.deletedAt),
  ],
)

export const documentVersions = pgTable(
  'document_versions',
  {
    id: primaryId(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'restrict' }),
    version: integer('version').notNull(),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    checksumSha256: text('checksum_sha256').notNull(),
    notes: text('notes'),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('document_versions_document_version_idx').on(table.documentId, table.version),
    index('document_versions_document_id_idx').on(table.documentId),
  ],
)
