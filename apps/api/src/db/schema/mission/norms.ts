import { sql } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import {
  check,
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
import { media } from '../content/media.js'
import { users } from '../users.js'

export const norms = pgTable(
  'norms',
  {
    id: primaryId(),
    type: text('type').notNull(),
    number: text('number').notNull(),
    year: integer('year').notNull(),
    issuingEntity: text('issuing_entity').notNull(),
    epigraph: text('epigraph').notNull(),
    summary: text('summary'),
    validityStatus: text('validity_status').notNull().default('vigente'),
    publicationDate: date('publication_date').notNull(),
    officialUrl: text('official_url'),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('norms_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex('norms_type_number_year_idx').on(table.type, table.number, table.year),
    index('norms_publication_date_idx').on(table.publicationDate),
    check('norms_year_range', sql`${table.year} between 1900 and 2100`),
    check(
      'norms_validity_status_allowed',
      sql`${table.validityStatus} in ('vigente', 'derogada', 'modificada', 'compilada')`,
    ),
  ],
)

export const normComments = pgTable(
  'norm_comments',
  {
    id: primaryId(),
    normId: uuid('norm_id').references(() => norms.id, { onDelete: 'restrict' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => normComments.id, {
      onDelete: 'restrict',
    }),
    commentType: text('comment_type').notNull(),
    title: text('title'),
    authorName: text('author_name'),
    authorEmail: text('author_email'),
    body: text('body').notNull(),
    status: text('status').notNull().default('pendiente'),
    moderatedBy: uuid('moderated_by').references(() => users.id, { onDelete: 'set null' }),
    moderatedAt: timestamp('moderated_at', { withTimezone: true }),
    commentPeriodStart: date('comment_period_start'),
    commentPeriodEnd: date('comment_period_end'),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    index('norm_comments_norm_created_at_idx').on(table.normId, table.createdAt),
    index('norm_comments_parent_status_idx').on(table.parentId, table.status),
    index('norm_comments_status_idx').on(table.status),
    check(
      'norm_comments_type_allowed',
      sql`${table.commentType} in ('proyecto_normativo', 'comentario')`,
    ),
    check(
      'norm_comments_status_allowed',
      sql`${table.status} in ('pendiente', 'aprobado', 'rechazado')`,
    ),
    check(
      'norm_comments_comment_parent',
      sql`${table.commentType} <> 'comentario' or ${table.parentId} is not null`,
    ),
  ],
)
