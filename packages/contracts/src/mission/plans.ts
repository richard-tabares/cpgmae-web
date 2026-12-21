import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'
import { dateOnlySchema } from './shared.js'

export const PLAN_TYPES = ['plan_accion', 'plan_desarrollo', 'plan_anticorrupcion', 'otro'] as const

export const planTypeSchema = z.enum(PLAN_TYPES)

export const planSchema = z.object({
  id: uuidSchema,
  type: planTypeSchema,
  name: z.string().min(1),
  period: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  validityStart: dateOnlySchema.nullable(),
  validityEnd: dateOnlySchema.nullable(),
  mediaId: uuidSchema.nullable(),
  slug: z.string().min(1),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const planListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: planTypeSchema.optional(),
    period: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicPlanListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: planTypeSchema.optional(),
    period: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
  })
  .strict()

export const createPlanSchema = z
  .object({
    type: planTypeSchema,
    name: z.string().trim().min(1).max(300),
    period: z.string().trim().min(1).max(40),
    year: z.number().int().min(1900).max(2100),
    validityStart: dateOnlySchema.optional(),
    validityEnd: dateOnlySchema.optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema,
  })
  .strict()

export const updatePlanSchema = z
  .object({
    type: planTypeSchema.optional(),
    name: z.string().trim().min(1).max(300).optional(),
    period: z.string().trim().min(1).max(40).optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    validityStart: dateOnlySchema.nullable().optional(),
    validityEnd: dateOnlySchema.nullable().optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema.optional(),
  })
  .strict()

export const planResponseSchema = createItemEnvelopeSchema(planSchema)
export const planListResponseSchema = createListEnvelopeSchema(planSchema)

export type Plan = z.infer<typeof planSchema>
export type PlanType = z.infer<typeof planTypeSchema>
export type PlanListQuery = z.infer<typeof planListQuerySchema>
export type PublicPlanListQuery = z.infer<typeof publicPlanListQuerySchema>
export type CreatePlanInput = z.infer<typeof createPlanSchema>
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>
