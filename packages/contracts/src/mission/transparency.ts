import { z } from 'zod'
import { createItemEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const TRANSPARENCY_CONTENT_TYPES = [
  'page',
  'document',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
] as const

export const transparencyContentTypeSchema = z.enum(TRANSPARENCY_CONTENT_TYPES)

export const transparencyItemSchema = z.object({
  id: uuidSchema,
  sectionId: uuidSchema,
  contentType: transparencyContentTypeSchema,
  contentId: uuidSchema,
  position: z.number().int().min(0),
  contentTitle: z.string(),
  contentSummary: z.string().nullable(),
  contentUrl: z.string(),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencySectionSchema = z.object({
  id: uuidSchema,
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable(),
  position: z.number().int().min(1).max(10),
  isMandatory: z.boolean(),
  legalBasis: z.string().nullable(),
  notApplicable: z.boolean(),
  justification: z.string().nullable(),
  itemCount: z.number().int().min(0),
  recentItems: z.array(transparencyItemSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencySectionDetailSchema = transparencySectionSchema.extend({
  items: z.array(transparencyItemSchema),
})

export const transparencyLandingSchema = z.object({
  sections: z.array(transparencySectionSchema),
})

export const transparencyLandingSectionSchema = transparencySectionSchema.extend({
  items: z.array(transparencyItemSchema),
})

export const transparencyLandingItemsSchema = z.object({
  sections: z.array(transparencyLandingSectionSchema),
})

export const updateTransparencySectionSchema = z
  .object({
    name: z.string().trim().min(1).max(300).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    notApplicable: z.boolean().optional(),
    justification: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()

export const createTransparencyItemSchema = z
  .object({
    sectionId: uuidSchema,
    contentType: transparencyContentTypeSchema,
    contentId: uuidSchema,
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const transparencyItemListQuerySchema = z
  .object({ sectionId: uuidSchema.optional() })
  .strict()

export const reorderTransparencyItemsSchema = z
  .object({
    items: z.array(z.object({ id: uuidSchema, position: z.number().int().min(0) }).strict()).min(1),
  })
  .strict()

export const transparencyActiveContentQuerySchema = z
  .object({
    contentType: transparencyContentTypeSchema,
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export const transparencyActiveContentSchema = z.object({
  contentId: uuidSchema,
  contentType: transparencyContentTypeSchema,
  title: z.string().min(1),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  status: z.enum(['draft', 'scheduled', 'published']),
  url: z.string().min(1),
})

export const transparencyActiveContentListSchema = z.object({
  items: z.array(transparencyActiveContentSchema),
})

export const transparencyActiveContentResponseSchema = createItemEnvelopeSchema(
  transparencyActiveContentListSchema,
)

export const transparencySectionResponseSchema = createItemEnvelopeSchema(
  transparencySectionDetailSchema,
)
export const transparencyLandingResponseSchema = createItemEnvelopeSchema(transparencyLandingSchema)
export const transparencyLandingItemsResponseSchema = createItemEnvelopeSchema(
  transparencyLandingItemsSchema,
)
export const transparencyItemResponseSchema = createItemEnvelopeSchema(transparencyItemSchema)
export const transparencyItemsSchema = z.object({ items: z.array(transparencyItemSchema) })
export const transparencyItemsResponseSchema = createItemEnvelopeSchema(transparencyItemsSchema)

export type TransparencyContentType = z.infer<typeof transparencyContentTypeSchema>
export type TransparencyItem = z.infer<typeof transparencyItemSchema>
export type TransparencySection = z.infer<typeof transparencySectionSchema>
export type TransparencyLandingSection = z.infer<typeof transparencyLandingSectionSchema>
export type TransparencySectionDetail = z.infer<typeof transparencySectionDetailSchema>
export type UpdateTransparencySectionInput = z.infer<typeof updateTransparencySectionSchema>
export type CreateTransparencyItemInput = z.infer<typeof createTransparencyItemSchema>
export type ReorderTransparencyItemsInput = z.infer<typeof reorderTransparencyItemsSchema>
export type TransparencyItems = z.infer<typeof transparencyItemsSchema>
export type TransparencyActiveContentQuery = z.infer<typeof transparencyActiveContentQuerySchema>
export type TransparencyActiveContent = z.infer<typeof transparencyActiveContentSchema>
