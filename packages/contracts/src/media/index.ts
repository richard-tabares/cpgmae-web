import { z } from 'zod'
import {
  createEnvelopeSchema,
  createItemEnvelopeSchema,
  createListEnvelopeSchema,
} from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from '../content/shared.js'

export const MEDIA_KINDS = ['image', 'document'] as const
export const THUMBNAIL_SIZES = [320, 768, 1280] as const

export const mediaKindSchema = z.enum(MEDIA_KINDS)
export const thumbnailSizeSchema = z.coerce
  .number()
  .int()
  .pipe(z.union([z.literal(320), z.literal(768), z.literal(1280)]))

const dateOnlySchema = z.iso.date()

const flexibleBooleanSchema = z.preprocess((value) => {
  if (typeof value === 'string') return value === 'true' || value === '1'
  return value
}, z.boolean())

export const mediaSchema = z.object({
  id: uuidSchema,
  storageKey: z.string().min(1),
  originalName: z.string().min(1),
  mimeType: z.string().min(1),
  extension: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  checksumSha256: z.string().length(64),
  kind: mediaKindSchema,
  visibility: z.enum(['public', 'private']),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  thumbnailKey: z.string().nullable(),
  altText: z.string().nullable(),
  caption: z.string().nullable(),
  credit: z.string().nullable(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  documentType: z.string().nullable(),
  publicationDate: dateOnlySchema.nullable(),
  source: z.string().nullable(),
  author: z.string().nullable(),
  accessibilityChecked: z.boolean(),
  accessibilityNotes: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const mediaListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    kind: mediaKindSchema.optional(),
    visibility: z.enum(['public', 'private']).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const updateMediaSchema = z
  .object({
    altText: z.string().trim().max(300).nullable().optional(),
    caption: z.string().trim().max(300).nullable().optional(),
    credit: z.string().trim().max(200).nullable().optional(),
    visibility: z.enum(['public', 'private']).optional(),
    title: z.string().trim().min(1).max(300).optional(),
    description: z.string().trim().min(1).max(2000).optional(),
    documentType: z.string().trim().min(1).max(80).optional(),
    publicationDate: dateOnlySchema.optional(),
    source: z.string().trim().max(200).nullable().optional(),
    author: z.string().trim().max(200).nullable().optional(),
    accessibilityChecked: flexibleBooleanSchema.optional(),
    accessibilityNotes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .refine(
    (input) =>
      input.altText !== undefined ||
      input.caption !== undefined ||
      input.credit !== undefined ||
      input.visibility !== undefined ||
      input.title !== undefined ||
      input.description !== undefined ||
      input.documentType !== undefined ||
      input.publicationDate !== undefined ||
      input.source !== undefined ||
      input.author !== undefined ||
      input.accessibilityChecked !== undefined ||
      input.accessibilityNotes !== undefined,
    'Indica al menos un cambio.',
  )

export const mediaUploadFieldsSchema = z
  .object({
    altText: z.string().trim().max(300).optional(),
    caption: z.string().trim().max(300).optional(),
    credit: z.string().trim().max(200).optional(),
    title: z.string().trim().min(1).max(300).optional(),
    description: z.string().trim().min(1).max(2000).optional(),
    documentType: z.string().trim().min(1).max(80).optional(),
    publicationDate: dateOnlySchema.optional(),
    source: z.string().trim().max(200).optional(),
    author: z.string().trim().max(200).optional(),
    accessibilityChecked: flexibleBooleanSchema.optional(),
    accessibilityNotes: z.string().trim().max(1000).optional(),
  })
  .strict()

export const publicMediaMetaSchema = z.object({
  id: uuidSchema,
  mimeType: z.string().min(1),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  altText: z.string().nullable(),
  caption: z.string().nullable(),
  credit: z.string().nullable(),
})

export const mediaResponseSchema = createItemEnvelopeSchema(mediaSchema)
export const mediaListResponseSchema = createListEnvelopeSchema(mediaSchema)
export const mediaUploadResponseSchema = createEnvelopeSchema(
  mediaSchema,
  z.object({ warnings: z.array(z.string()) }),
)
export const publicMediaMetaResponseSchema = createItemEnvelopeSchema(publicMediaMetaSchema)

export type Media = z.infer<typeof mediaSchema>
export type MediaKind = z.infer<typeof mediaKindSchema>
export type ThumbnailSize = z.infer<typeof thumbnailSizeSchema>
export type MediaListQuery = z.infer<typeof mediaListQuerySchema>
export type MediaUploadFields = z.infer<typeof mediaUploadFieldsSchema>
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>
