import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { contentDocumentSchema, contentDocumentsInputSchema } from './attachments.js'
import { booleanQuerySchema, contentStatusSchema, slugSchema } from './shared.js'

export const PAGE_SECTIONS = [
  'institucional',
  'transparencia',
  'atencion',
  'participa',
  'planes',
  'datos-abiertos',
  'politicas',
  'otra',
] as const

export const pageSectionSchema = z.enum(PAGE_SECTIONS)

export const pageSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  section: pageSectionSchema,
  excerpt: z.string().nullable(),
  bodyHtml: z.string(),
  bodyText: z.string(),
  metaTitle: z.string().nullable(),
  metaDescription: z.string().nullable(),
  publishedAt: isoDateTimeSchema,
  status: contentStatusSchema,
  url: z.string().min(1),
  documents: z.array(contentDocumentSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const pageListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    section: pageSectionSchema.optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicPageListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    section: pageSectionSchema.optional(),
  })
  .strict()

export const createPageSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    slug: slugSchema,
    section: pageSectionSchema,
    excerpt: z.string().trim().max(500).optional(),
    bodyHtml: z.string().trim().min(1).max(100_000),
    metaTitle: z.string().trim().max(200).optional(),
    metaDescription: z.string().trim().max(500).optional(),
    publishedAt: isoDateTimeSchema.optional(),
    documents: contentDocumentsInputSchema.optional(),
  })
  .strict()

export const updatePageSchema = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    section: pageSectionSchema.optional(),
    excerpt: z.string().trim().max(500).nullable().optional(),
    bodyHtml: z.string().trim().min(1).max(100_000).optional(),
    metaTitle: z.string().trim().max(200).nullable().optional(),
    metaDescription: z.string().trim().max(500).nullable().optional(),
    publishedAt: isoDateTimeSchema.optional(),
    documents: contentDocumentsInputSchema.optional(),
  })
  .strict()

export const pageResponseSchema = createItemEnvelopeSchema(pageSchema)
export const pageListResponseSchema = createListEnvelopeSchema(pageSchema)

export type Page = z.infer<typeof pageSchema>
export type PageListQuery = z.infer<typeof pageListQuerySchema>
export type PublicPageListQuery = z.infer<typeof publicPageListQuerySchema>
export type CreatePageInput = z.infer<typeof createPageSchema>
export type UpdatePageInput = z.infer<typeof updatePageSchema>
export type PageSection = z.infer<typeof pageSectionSchema>
