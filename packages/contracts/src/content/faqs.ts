import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from './shared.js'

export const faqSchema = z.object({
  id: uuidSchema,
  question: z.string().min(1),
  answerHtml: z.string(),
  answerText: z.string(),
  category: z.string().min(1),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const faqListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicFaqListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(120).optional(),
  })
  .strict()

export const createFaqSchema = z
  .object({
    question: z.string().trim().min(1).max(500),
    answerHtml: z.string().trim().min(1).max(50_000),
    category: z.string().trim().min(1).max(120),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const updateFaqSchema = z
  .object({
    question: z.string().trim().min(1).max(500).optional(),
    answerHtml: z.string().trim().min(1).max(50_000).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const reorderFaqsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: uuidSchema,
            position: z.number().int().min(0),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()

export const faqResponseSchema = createItemEnvelopeSchema(faqSchema)
export const faqListResponseSchema = createListEnvelopeSchema(faqSchema)

export type Faq = z.infer<typeof faqSchema>
export type FaqListQuery = z.infer<typeof faqListQuerySchema>
export type PublicFaqListQuery = z.infer<typeof publicFaqListQuerySchema>
export type CreateFaqInput = z.infer<typeof createFaqSchema>
export type UpdateFaqInput = z.infer<typeof updateFaqSchema>
export type ReorderFaqsInput = z.infer<typeof reorderFaqsSchema>
