import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const MEDIA_KINDS = ['image', 'document'] as const
export const THUMBNAIL_SIZES = [320, 768, 1280] as const

export const mediaKindSchema = z.enum(MEDIA_KINDS)
export const thumbnailSizeSchema = z.coerce
  .number()
  .int()
  .pipe(z.union([z.literal(320), z.literal(768), z.literal(1280)]))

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
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const mediaListQuerySchema = paginationQuerySchema
  .extend({
    kind: mediaKindSchema.optional(),
    visibility: z.enum(['public', 'private']).optional(),
  })
  .strict()

export const mediaUploadFieldsSchema = z
  .object({
    altText: z.string().trim().max(300).optional(),
    caption: z.string().trim().max(300).optional(),
    credit: z.string().trim().max(200).optional(),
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
export const publicMediaMetaResponseSchema = createItemEnvelopeSchema(publicMediaMetaSchema)

export type Media = z.infer<typeof mediaSchema>
export type MediaKind = z.infer<typeof mediaKindSchema>
export type ThumbnailSize = z.infer<typeof thumbnailSizeSchema>
export type MediaListQuery = z.infer<typeof mediaListQuerySchema>
export type MediaUploadFields = z.infer<typeof mediaUploadFieldsSchema>
