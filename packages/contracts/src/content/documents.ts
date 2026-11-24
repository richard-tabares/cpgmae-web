import { z } from 'zod'
import {
  createEnvelopeSchema,
  createItemEnvelopeSchema,
  createListEnvelopeSchema,
} from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from './shared.js'

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.')

const dateOnlySchema = z.iso.date()

export const documentSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().min(1),
  documentType: z.string().min(1),
  publicationDate: dateOnlySchema,
  source: z.string().nullable(),
  author: z.string().nullable(),
  mediaId: uuidSchema,
  checksumSha256: z.string().length(64),
  currentVersion: z.number().int().positive(),
  accessibilityChecked: z.boolean(),
  accessibilityNotes: z.string().nullable(),
  transparencySectionCodes: z.array(z.string().min(1)),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const documentVersionSchema = z.object({
  id: uuidSchema,
  documentId: uuidSchema,
  version: z.number().int().positive(),
  mediaId: uuidSchema,
  checksumSha256: z.string().length(64),
  notes: z.string().nullable(),
  publishedAt: isoDateTimeSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const publicDocumentVersionSchema = z.object({
  id: uuidSchema,
  version: z.number().int().positive(),
  publishedAt: isoDateTimeSchema,
  notes: z.string().nullable(),
  mediaOriginalName: z.string().nullable(),
})

export const documentListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    documentType: z.string().trim().min(1).max(80).optional(),
    sectionCode: z.string().trim().min(1).max(80).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const createDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    slug: slugSchema,
    description: z.string().trim().min(1).max(2000),
    documentType: z.string().trim().min(1).max(80),
    publicationDate: dateOnlySchema,
    source: z.string().trim().max(200).optional(),
    author: z.string().trim().max(200).optional(),
    mediaId: uuidSchema,
    accessibilityChecked: z.boolean(),
    accessibilityNotes: z.string().trim().max(1000).optional(),
    transparencySectionCodes: z.array(z.string().trim().min(1).max(80)).min(1),
  })
  .strict()

export const updateDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().min(1).max(2000).optional(),
    documentType: z.string().trim().min(1).max(80).optional(),
    publicationDate: dateOnlySchema.optional(),
    source: z.string().trim().max(200).nullable().optional(),
    author: z.string().trim().max(200).nullable().optional(),
    accessibilityChecked: z.boolean().optional(),
    accessibilityNotes: z.string().trim().max(1000).nullable().optional(),
    transparencySectionCodes: z.array(z.string().trim().min(1).max(80)).min(1).optional(),
  })
  .strict()

export const createDocumentVersionSchema = z
  .object({
    mediaId: uuidSchema,
    notes: z.string().trim().max(1000).optional(),
    accessibilityChecked: z.boolean(),
    accessibilityNotes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const documentResponseSchema = createItemEnvelopeSchema(documentSchema)
export const documentListResponseSchema = createListEnvelopeSchema(documentSchema)
export const documentCreateResponseSchema = createEnvelopeSchema(
  documentSchema,
  z.object({ warnings: z.array(z.string()) }),
)
export const documentVersionResponseSchema = createItemEnvelopeSchema(documentVersionSchema)
export const documentVersionListResponseSchema = createListEnvelopeSchema(documentVersionSchema)
export const publicDocumentVersionListResponseSchema = createListEnvelopeSchema(
  publicDocumentVersionSchema,
)

export type Document = z.infer<typeof documentSchema>
export type DocumentVersion = z.infer<typeof documentVersionSchema>
export type PublicDocumentVersion = z.infer<typeof publicDocumentVersionSchema>
export type DocumentListQuery = z.infer<typeof documentListQuerySchema>
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>
export type CreateDocumentVersionInput = z.infer<typeof createDocumentVersionSchema>
