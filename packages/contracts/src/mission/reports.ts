import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'
import { dateOnlySchema } from './shared.js'

export const REPORT_TYPES = [
  'informe_gestion',
  'rendicion_cuentas',
  'informe_anual',
  'otro',
] as const

export const reportTypeSchema = z.enum(REPORT_TYPES)

export const reportSchema = z.object({
  id: uuidSchema,
  type: reportTypeSchema,
  title: z.string().min(1),
  period: z.string().nullable(),
  year: z.number().int().min(1900).max(2100),
  publicationDate: dateOnlySchema,
  mediaId: uuidSchema.nullable(),
  slug: z.string().min(1),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const reportListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: reportTypeSchema.optional(),
    period: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicReportListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: reportTypeSchema.optional(),
    period: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
  })
  .strict()

export const createReportSchema = z
  .object({
    type: reportTypeSchema,
    title: z.string().trim().min(1).max(300),
    period: z.string().trim().max(40).optional(),
    year: z.number().int().min(1900).max(2100),
    publicationDate: dateOnlySchema,
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema,
  })
  .strict()

export const updateReportSchema = z
  .object({
    type: reportTypeSchema.optional(),
    title: z.string().trim().min(1).max(300).optional(),
    period: z.string().trim().max(40).nullable().optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    publicationDate: dateOnlySchema.optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema.optional(),
  })
  .strict()

export const reportResponseSchema = createItemEnvelopeSchema(reportSchema)
export const reportListResponseSchema = createListEnvelopeSchema(reportSchema)

export type Report = z.infer<typeof reportSchema>
export type ReportType = z.infer<typeof reportTypeSchema>
export type ReportListQuery = z.infer<typeof reportListQuerySchema>
export type PublicReportListQuery = z.infer<typeof publicReportListQuerySchema>
export type CreateReportInput = z.infer<typeof createReportSchema>
export type UpdateReportInput = z.infer<typeof updateReportSchema>
