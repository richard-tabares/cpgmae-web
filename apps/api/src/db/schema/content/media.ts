import { sql } from 'drizzle-orm'
import { bigint, boolean, check, date, index, integer, pgTable, text } from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const media = pgTable(
  'media',
  {
    id: primaryId(),
    storageKey: text('storage_key').notNull().unique(),
    originalName: text('original_name').notNull(),
    mimeType: text('mime_type').notNull(),
    extension: text('extension').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    checksumSha256: text('checksum_sha256').notNull(),
    kind: text('kind').notNull(),
    visibility: text('visibility').notNull().default('private'),
    width: integer('width'),
    height: integer('height'),
    thumbnailKey: text('thumbnail_key'),
    altText: text('alt_text'),
    caption: text('caption'),
    credit: text('credit'),
    title: text('title'),
    description: text('description'),
    documentType: text('document_type'),
    publicationDate: date('publication_date'),
    source: text('source'),
    author: text('author'),
    accessibilityChecked: boolean('accessibility_checked').notNull().default(false),
    accessibilityNotes: text('accessibility_notes'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    check('media_size_bytes_positive', sql`${table.sizeBytes} > 0`),
    check(
      'media_kind_allowed',
      sql`${table.kind} in ('image', 'document', 'video', 'audio', 'other')`,
    ),
    check('media_visibility_allowed', sql`${table.visibility} in ('public', 'private')`),
    index('media_checksum_sha256_idx').on(table.checksumSha256),
    index('media_visibility_idx').on(table.visibility),
    index('media_kind_idx').on(table.kind),
    index('media_document_type_idx').on(table.documentType),
    index('media_publication_date_idx').on(table.publicationDate),
    index('media_deleted_at_idx').on(table.deletedAt),
  ],
)
