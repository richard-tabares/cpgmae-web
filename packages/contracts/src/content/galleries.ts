import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from './shared.js'

export const galleryItemSchema = z.object({
  id: uuidSchema,
  galleryId: uuidSchema,
  mediaId: uuidSchema,
  altText: z.string(),
  caption: z.string().nullable(),
  credit: z.string().nullable(),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const gallerySchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().nullable(),
  coverMediaId: uuidSchema.nullable(),
  items: z.array(galleryItemSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const galleryListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicGalleryListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
  })
  .strict()

export const createGallerySchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    slug: slugSchema,
    description: z.string().trim().max(2000).optional(),
    coverMediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const updateGallerySchema = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    coverMediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const createGalleryItemSchema = z
  .object({
    mediaId: uuidSchema,
    altText: z.string().trim().min(1).max(500),
    caption: z.string().trim().max(500).optional(),
    credit: z.string().trim().max(200).optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const deleteGalleryItemSchema = z.object({ itemId: uuidSchema }).strict()

export const galleryResponseSchema = createItemEnvelopeSchema(gallerySchema)
export const galleryListResponseSchema = createListEnvelopeSchema(gallerySchema)

export type GalleryItem = z.infer<typeof galleryItemSchema>
export type Gallery = z.infer<typeof gallerySchema>
export type GalleryListQuery = z.infer<typeof galleryListQuerySchema>
export type PublicGalleryListQuery = z.infer<typeof publicGalleryListQuerySchema>
export type CreateGalleryInput = z.infer<typeof createGallerySchema>
export type UpdateGalleryInput = z.infer<typeof updateGallerySchema>
export type CreateGalleryItemInput = z.infer<typeof createGalleryItemSchema>
export type DeleteGalleryItemInput = z.infer<typeof deleteGalleryItemSchema>
