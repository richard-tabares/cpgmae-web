import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'

const dateOnlySchema = z.iso.date()
const httpUrlSchema = z
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'Usa una URL HTTP o HTTPS.')

export const NORM_TYPES = [
  'ley',
  'decreto',
  'resolucion',
  'acuerdo',
  'circular',
  'ordenanza',
  'otro',
] as const
export const NORM_VALIDITY_STATUSES = ['vigente', 'derogada', 'modificada', 'compilada'] as const
export const NORM_COMMENT_STATUSES = ['pendiente', 'aprobado', 'rechazado'] as const

export const normTypeSchema = z.enum(NORM_TYPES)
export const normValidityStatusSchema = z.enum(NORM_VALIDITY_STATUSES)
export const normCommentStatusSchema = z.enum(NORM_COMMENT_STATUSES)

export const normSchema = z.object({
  id: uuidSchema,
  type: normTypeSchema,
  number: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  issuingEntity: z.string().min(1),
  epigraph: z.string().min(1),
  summary: z.string().nullable(),
  validityStatus: normValidityStatusSchema,
  publicationDate: dateOnlySchema,
  officialUrl: z.string().nullable(),
  mediaId: uuidSchema.nullable(),
  slug: z.string().min(1),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const normListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: normTypeSchema.optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    validityStatus: normValidityStatusSchema.optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicNormListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    type: normTypeSchema.optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    validityStatus: normValidityStatusSchema.optional(),
  })
  .strict()

export const createNormSchema = z
  .object({
    type: normTypeSchema,
    number: z.string().trim().min(1).max(80),
    year: z.number().int().min(1900).max(2100),
    issuingEntity: z.string().trim().min(1).max(300),
    epigraph: z.string().trim().min(1).max(500),
    summary: z.string().trim().max(3000).optional(),
    validityStatus: normValidityStatusSchema.optional(),
    publicationDate: dateOnlySchema,
    officialUrl: httpUrlSchema.optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema,
  })
  .strict()

export const updateNormSchema = z
  .object({
    type: normTypeSchema.optional(),
    number: z.string().trim().min(1).max(80).optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    issuingEntity: z.string().trim().min(1).max(300).optional(),
    epigraph: z.string().trim().min(1).max(500).optional(),
    summary: z.string().trim().max(3000).nullable().optional(),
    validityStatus: normValidityStatusSchema.optional(),
    publicationDate: dateOnlySchema.optional(),
    officialUrl: httpUrlSchema.nullable().optional(),
    mediaId: uuidSchema.nullable().optional(),
    slug: slugSchema.optional(),
  })
  .strict()

export const normCommentSchema = z.object({
  id: uuidSchema,
  normId: uuidSchema.nullable(),
  parentId: uuidSchema.nullable(),
  commentType: z.enum(['proyecto_normativo', 'comentario']),
  title: z.string().nullable(),
  authorName: z.string().nullable(),
  authorEmail: z.string().nullable(),
  body: z.string(),
  status: normCommentStatusSchema,
  moderatedBy: uuidSchema.nullable(),
  moderatedAt: isoDateTimeSchema.nullable(),
  commentPeriodStart: dateOnlySchema.nullable(),
  commentPeriodEnd: dateOnlySchema.nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const publicNormCommentSchema = z.object({
  id: uuidSchema,
  parentId: uuidSchema.nullable(),
  authorName: z.string().nullable(),
  body: z.string(),
  createdAt: isoDateTimeSchema,
})

export const publicNormProjectSchema = z.object({
  id: uuidSchema,
  title: z.string().nullable(),
  body: z.string(),
  commentPeriodStart: dateOnlySchema.nullable(),
  commentPeriodEnd: dateOnlySchema.nullable(),
})

export const publicNormProjectSummarySchema = publicNormProjectSchema.extend({
  normId: uuidSchema.nullable(),
  normSlug: z.string().nullable(),
  normTitle: z.string().nullable(),
  isOpen: z.boolean(),
})

export const normCommentListQuerySchema = paginationQuerySchema
  .extend({
    normId: uuidSchema.optional(),
    status: normCommentStatusSchema.optional(),
  })
  .strict()

export const publicNormProjectListQuerySchema = paginationQuerySchema

export const createNormProjectSchema = z
  .object({
    commentType: z.literal('proyecto_normativo'),
    normId: uuidSchema,
    title: z.string().trim().min(1).max(300),
    body: z.string().trim().min(1).max(5000),
    commentPeriodStart: dateOnlySchema,
    commentPeriodEnd: dateOnlySchema,
  })
  .strict()

export const createPublicNormCommentSchema = z
  .object({
    parentId: uuidSchema,
    authorName: z.string().trim().min(1).max(200),
    authorEmail: z.email().max(320),
    body: z.string().trim().min(1).max(5000),
  })
  .strict()

export const moderateNormCommentSchema = z
  .object({ status: z.enum(['aprobado', 'rechazado']) })
  .strict()

export const publicNormCommentsSchema = z.object({
  project: publicNormProjectSchema.nullable(),
  comments: z.array(publicNormCommentSchema),
})

export const normResponseSchema = createItemEnvelopeSchema(normSchema)
export const normListResponseSchema = createListEnvelopeSchema(normSchema)
export const normCommentResponseSchema = createItemEnvelopeSchema(normCommentSchema)
export const normCommentListResponseSchema = createListEnvelopeSchema(normCommentSchema)
export const publicNormCommentResponseSchema = createItemEnvelopeSchema(publicNormCommentSchema)
export const publicNormCommentsResponseSchema = createItemEnvelopeSchema(publicNormCommentsSchema)
export const publicNormProjectListResponseSchema = createListEnvelopeSchema(
  publicNormProjectSummarySchema,
)

export type Norm = z.infer<typeof normSchema>
export type NormType = z.infer<typeof normTypeSchema>
export type NormValidityStatus = z.infer<typeof normValidityStatusSchema>
export type NormListQuery = z.infer<typeof normListQuerySchema>
export type PublicNormListQuery = z.infer<typeof publicNormListQuerySchema>
export type CreateNormInput = z.infer<typeof createNormSchema>
export type UpdateNormInput = z.infer<typeof updateNormSchema>
export type NormComment = z.infer<typeof normCommentSchema>
export type NormCommentListQuery = z.infer<typeof normCommentListQuerySchema>
export type PublicNormProjectListQuery = z.infer<typeof publicNormProjectListQuerySchema>
export type CreateNormProjectInput = z.infer<typeof createNormProjectSchema>
export type CreatePublicNormCommentInput = z.infer<typeof createPublicNormCommentSchema>
export type ModerateNormCommentInput = z.infer<typeof moderateNormCommentSchema>
export type PublicNormComments = z.infer<typeof publicNormCommentsSchema>
export type PublicNormProjectSummary = z.infer<typeof publicNormProjectSummarySchema>
