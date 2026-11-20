import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'
import { media } from '../content/media.js'

export const datasets = pgTable(
  'datasets',
  {
    id: primaryId(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    formats: text('formats')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    license: text('license').notNull(),
    datosGovUrl: text('datos_gov_url'),
    publicationDate: date('publication_date'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('datasets_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('datasets_publication_date_idx').on(table.publicationDate),
  ],
)

export const datasetResources = pgTable(
  'dataset_resources',
  {
    id: primaryId(),
    datasetId: uuid('dataset_id')
      .notNull()
      .references(() => datasets.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    format: text('format').notNull(),
    mediaId: uuid('media_id').references(() => media.id, { onDelete: 'restrict' }),
    url: text('url'),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    index('dataset_resources_dataset_id_idx').on(table.datasetId),
    check(
      'dataset_resources_has_source',
      sql`${table.mediaId} is not null or ${table.url} is not null`,
    ),
  ],
)
