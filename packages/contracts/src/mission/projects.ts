import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'
import { dateOnlySchema, decimalSchema } from './shared.js'

export const PROJECT_STATUSES = [
  'formulacion',
  'en_ejecucion',
  'terminado',
  'suspendido',
  'otro',
] as const

export const projectStatusSchema = z.enum(PROJECT_STATUSES)

export const projectSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  descriptionHtml: z.string().nullable(),
  descriptionText: z.string().nullable(),
  status: projectStatusSchema,
  year: z.number().int().min(1900).max(2100),
  startDate: dateOnlySchema.nullable(),
  endDate: dateOnlySchema.nullable(),
  budget: z.string().nullable(),
  mediaId: uuidSchema.nullable(),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const projectListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    status: projectStatusSchema.optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicProjectListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    status: projectStatusSchema.optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
  })
  .strict()

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(300),
    descriptionHtml: z.string().trim().max(20000).optional(),
    status: projectStatusSchema,
    year: z.number().int().min(1900).max(2100),
    startDate: dateOnlySchema.optional(),
    endDate: dateOnlySchema.optional(),
    budget: decimalSchema.optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema,
  })
  .strict()

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(300).optional(),
    descriptionHtml: z.string().trim().max(20000).nullable().optional(),
    status: projectStatusSchema.optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    startDate: dateOnlySchema.nullable().optional(),
    endDate: dateOnlySchema.nullable().optional(),
    budget: decimalSchema.nullable().optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema.optional(),
  })
  .strict()

export const projectResponseSchema = createItemEnvelopeSchema(projectSchema)
export const projectListResponseSchema = createListEnvelopeSchema(projectSchema)

export type Project = z.infer<typeof projectSchema>
export type ProjectStatus = z.infer<typeof projectStatusSchema>
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>
export type PublicProjectListQuery = z.infer<typeof publicProjectListQuerySchema>
export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>
