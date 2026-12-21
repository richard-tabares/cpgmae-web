import { z } from 'zod'
import { createItemEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const TRANSPARENCY_CONTENT_TYPES = [
  'page',
  'media',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
  'link',
] as const

export const TRANSPARENCY_LINKED_CONTENT_TYPES = [
  'page',
  'media',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
] as const

export const transparencyContentTypeSchema = z.enum(TRANSPARENCY_CONTENT_TYPES)
export const transparencyLinkedContentTypeSchema = z.enum(TRANSPARENCY_LINKED_CONTENT_TYPES)

export const transparencyLinkUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(
    (value) =>
      /^https?:\/\/[^\s]+$/i.test(value) ||
      (value.startsWith('/') && !value.startsWith('//') && !/\s/.test(value)),
    'Ingresa una URL http(s) válida o una ruta interna que inicie con /.',
  )

export const transparencyItemSchema = z.object({
  id: uuidSchema,
  subsectionId: uuidSchema,
  contentType: transparencyContentTypeSchema,
  contentId: uuidSchema.nullable(),
  position: z.number().int().min(0),
  contentTitle: z.string(),
  contentSummary: z.string().nullable(),
  contentUrl: z.string(),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  isExternal: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencySubsectionSchema = z.object({
  id: uuidSchema,
  sectionId: uuidSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  position: z.number().int().min(0),
  itemCount: z.number().int().min(0),
  recentItems: z.array(transparencyItemSchema),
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
  subsections: z.array(transparencySubsectionSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const transparencyLandingSubsectionSchema = transparencySubsectionSchema.extend({
  items: z.array(transparencyItemSchema),
})

export const transparencyLandingSectionSchema = transparencySectionSchema.extend({
  subsections: z.array(transparencyLandingSubsectionSchema),
})

export const transparencySectionDetailSchema = transparencySectionSchema.extend({
  items: z.array(transparencyItemSchema),
})

export const transparencyLandingSchema = z.object({
  sections: z.array(transparencySectionSchema),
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

export const createTransparencySubsectionSchema = z
  .object({
    name: z.string().trim().min(1).max(300),
    description: z.string().trim().max(2000).nullable().optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const updateTransparencySubsectionSchema = z
  .object({
    name: z.string().trim().min(1).max(300).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()
  .refine(
    (input) => input.name !== undefined || input.description !== undefined,
    'Indica al menos un cambio.',
  )

export const reorderTransparencySubsectionsSchema = z
  .object({
    items: z.array(z.object({ id: uuidSchema, position: z.number().int().min(0) }).strict()).min(1),
  })
  .strict()

export const createTransparencyItemLinkSchema = z
  .object({
    subsectionId: uuidSchema,
    contentType: z.literal('link'),
    title: z.string().trim().min(1).max(300),
    url: transparencyLinkUrlSchema,
    summary: z.string().trim().max(2000).optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const createTransparencyItemContentSchema = z
  .object({
    subsectionId: uuidSchema,
    contentType: transparencyLinkedContentTypeSchema,
    contentId: uuidSchema,
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const createTransparencyItemSchema = z.union([
  createTransparencyItemLinkSchema,
  createTransparencyItemContentSchema,
])

export const transparencyItemListQuerySchema = z
  .object({ subsectionId: uuidSchema.optional() })
  .strict()

export const transparencyActiveContentQuerySchema = z
  .object({
    contentType: transparencyContentTypeSchema.exclude(['link']),
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export const transparencyActiveContentSchema = z.object({
  contentId: uuidSchema,
  contentType: transparencyLinkedContentTypeSchema,
  title: z.string().min(1),
  contentPublishedAt: isoDateTimeSchema.nullable(),
  status: z.enum(['draft', 'scheduled', 'published', 'public', 'private']),
  url: z.string().min(1),
  detail: z.string().nullable(),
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
export const transparencySubsectionResponseSchema = createItemEnvelopeSchema(
  transparencySubsectionSchema,
)
export const transparencyItemResponseSchema = createItemEnvelopeSchema(transparencyItemSchema)
export const transparencyItemsSchema = z.object({ items: z.array(transparencyItemSchema) })
export const transparencyItemsResponseSchema = createItemEnvelopeSchema(transparencyItemsSchema)

export type TransparencyContentType = z.infer<typeof transparencyContentTypeSchema>
export type TransparencyLinkedContentType = z.infer<typeof transparencyLinkedContentTypeSchema>
export type TransparencyItem = z.infer<typeof transparencyItemSchema>
export type TransparencySubsection = z.infer<typeof transparencySubsectionSchema>
export type TransparencyLandingSubsection = z.infer<typeof transparencyLandingSubsectionSchema>
export type TransparencySection = z.infer<typeof transparencySectionSchema>
export type TransparencyLandingSection = z.infer<typeof transparencyLandingSectionSchema>
export type TransparencySectionDetail = z.infer<typeof transparencySectionDetailSchema>
export type UpdateTransparencySectionInput = z.infer<typeof updateTransparencySectionSchema>
export type CreateTransparencySubsectionInput = z.infer<typeof createTransparencySubsectionSchema>
export type UpdateTransparencySubsectionInput = z.infer<typeof updateTransparencySubsectionSchema>
export type ReorderTransparencySubsectionsInput = z.infer<
  typeof reorderTransparencySubsectionsSchema
>
export type CreateTransparencyItemLinkInput = z.infer<typeof createTransparencyItemLinkSchema>
export type CreateTransparencyItemContentInput = z.infer<typeof createTransparencyItemContentSchema>
export type CreateTransparencyItemInput = z.infer<typeof createTransparencyItemSchema>
export type TransparencyItems = z.infer<typeof transparencyItemsSchema>
export type TransparencyActiveContentQuery = z.infer<typeof transparencyActiveContentQuerySchema>
export type TransparencyActiveContent = z.infer<typeof transparencyActiveContentSchema>
