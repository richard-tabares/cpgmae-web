import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from '../content/shared.js'
import { decimalSchema } from './shared.js'

export const BUDGET_ITEM_CATEGORIES = ['ingreso', 'gasto'] as const

export const budgetItemCategorySchema = z.enum(BUDGET_ITEM_CATEGORIES)

export const budgetItemSchema = z.object({
  id: uuidSchema,
  budgetId: uuidSchema,
  code: z.string().min(1),
  name: z.string().min(1),
  category: budgetItemCategorySchema,
  assignedAmount: z.string(),
  executedAmount: z.string(),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const budgetSchema = z.object({
  id: uuidSchema,
  year: z.number().int().min(1900).max(2100),
  approvedTotal: z.string().nullable(),
  executedTotal: z.string().nullable(),
  notes: z.string().nullable(),
  mediaId: uuidSchema.nullable(),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const budgetDetailSchema = budgetSchema.extend({
  items: z.array(budgetItemSchema),
})

export const budgetListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicBudgetListQuerySchema = paginationQuerySchema
  .extend({
    year: z.coerce.number().int().min(1900).max(2100).optional(),
  })
  .strict()

export const createBudgetSchema = z
  .object({
    year: z.number().int().min(1900).max(2100),
    approvedTotal: decimalSchema.nullable().optional(),
    executedTotal: decimalSchema.nullable().optional(),
    notes: z.string().trim().max(3000).optional(),
    mediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const updateBudgetSchema = z
  .object({
    year: z.number().int().min(1900).max(2100).optional(),
    approvedTotal: decimalSchema.nullable().optional(),
    executedTotal: decimalSchema.nullable().optional(),
    notes: z.string().trim().max(3000).nullable().optional(),
    mediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const createBudgetItemSchema = z
  .object({
    code: z.string().trim().min(1).max(80),
    name: z.string().trim().min(1).max(300),
    category: budgetItemCategorySchema,
    assignedAmount: decimalSchema.optional(),
    executedAmount: decimalSchema.optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const updateBudgetItemSchema = z
  .object({
    id: uuidSchema.optional(),
    code: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(300).optional(),
    category: budgetItemCategorySchema.optional(),
    assignedAmount: decimalSchema.optional(),
    executedAmount: decimalSchema.optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const deleteBudgetItemSchema = z.object({ id: uuidSchema }).strict()

export const budgetResponseSchema = createItemEnvelopeSchema(budgetDetailSchema)
export const budgetListResponseSchema = createListEnvelopeSchema(budgetSchema)
export const budgetItemResponseSchema = createItemEnvelopeSchema(budgetItemSchema)

export type Budget = z.infer<typeof budgetSchema>
export type BudgetDetail = z.infer<typeof budgetDetailSchema>
export type BudgetItem = z.infer<typeof budgetItemSchema>
export type BudgetItemCategory = z.infer<typeof budgetItemCategorySchema>
export type BudgetListQuery = z.infer<typeof budgetListQuerySchema>
export type PublicBudgetListQuery = z.infer<typeof publicBudgetListQuerySchema>
export type CreateBudgetInput = z.infer<typeof createBudgetSchema>
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>
export type CreateBudgetItemInput = z.infer<typeof createBudgetItemSchema>
export type UpdateBudgetItemInput = z.infer<typeof updateBudgetItemSchema>
