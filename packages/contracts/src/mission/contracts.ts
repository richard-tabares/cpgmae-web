import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'

const dateOnlySchema = z.iso.date()
const httpUrlSchema = z
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'Usa una URL HTTP o HTTPS.')
const decimalSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d{1,2})?$/, 'Usa un valor numérico no negativo con hasta dos decimales.')

export const CONTRACT_TYPES = ['contrato', 'convenio'] as const
export const CONTRACT_STATUSES = [
  'celebrado',
  'en_ejecucion',
  'terminado',
  'liquidado',
  'otro',
] as const

export const contractTypeSchema = z.enum(CONTRACT_TYPES)
export const contractStatusSchema = z.enum(CONTRACT_STATUSES)

export const contractDocumentSchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  mediaId: uuidSchema,
  documentType: z.string().min(1),
  title: z.string().min(1),
  mediaOriginalName: z.string(),
  mediaMimeType: z.string(),
  mediaSizeBytes: z.number().int().positive(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const contractSchema = z.object({
  id: uuidSchema,
  contractType: contractTypeSchema,
  number: z.string().min(1),
  object: z.string().min(1),
  contractor: z.string().min(1),
  contractorDocument: z.string().nullable(),
  value: z.string(),
  modality: z.string().nullable(),
  startDate: dateOnlySchema.nullable(),
  endDate: dateOnlySchema.nullable(),
  status: contractStatusSchema,
  secopUrl: z.string().nullable(),
  slug: z.string().min(1),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const contractDetailSchema = contractSchema.extend({
  documents: z.array(contractDocumentSchema),
})

export const contractListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    contractType: contractTypeSchema.optional(),
    status: contractStatusSchema.optional(),
    dateFrom: dateOnlySchema.optional(),
    dateTo: dateOnlySchema.optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicContractListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    contractType: contractTypeSchema.optional(),
    status: contractStatusSchema.optional(),
    dateFrom: dateOnlySchema.optional(),
    dateTo: dateOnlySchema.optional(),
  })
  .strict()

export const createContractSchema = z
  .object({
    contractType: contractTypeSchema,
    number: z.string().trim().min(1).max(100),
    object: z.string().trim().min(1).max(2000),
    contractor: z.string().trim().min(1).max(300),
    contractorDocument: z.string().trim().max(80).optional(),
    value: decimalSchema,
    modality: z.string().trim().max(200).optional(),
    startDate: dateOnlySchema.optional(),
    endDate: dateOnlySchema.optional(),
    status: contractStatusSchema,
    secopUrl: httpUrlSchema.optional(),
    slug: slugSchema,
  })
  .strict()

export const updateContractSchema = z
  .object({
    contractType: contractTypeSchema.optional(),
    number: z.string().trim().min(1).max(100).optional(),
    object: z.string().trim().min(1).max(2000).optional(),
    contractor: z.string().trim().min(1).max(300).optional(),
    contractorDocument: z.string().trim().max(80).nullable().optional(),
    value: decimalSchema.optional(),
    modality: z.string().trim().max(200).nullable().optional(),
    startDate: dateOnlySchema.nullable().optional(),
    endDate: dateOnlySchema.nullable().optional(),
    status: contractStatusSchema.optional(),
    secopUrl: httpUrlSchema.nullable().optional(),
    slug: slugSchema.optional(),
  })
  .strict()

export const createContractDocumentSchema = z
  .object({
    mediaId: uuidSchema,
    documentType: z.string().trim().min(1).max(120),
    title: z.string().trim().min(1).max(300),
  })
  .strict()

export const deleteContractDocumentSchema = z.object({ documentId: uuidSchema }).strict()

export const contractResponseSchema = createItemEnvelopeSchema(contractDetailSchema)
export const contractListResponseSchema = createListEnvelopeSchema(contractSchema)
export const contractDocumentResponseSchema = createItemEnvelopeSchema(contractDocumentSchema)

export type Contract = z.infer<typeof contractSchema>
export type ContractDetail = z.infer<typeof contractDetailSchema>
export type ContractDocument = z.infer<typeof contractDocumentSchema>
export type ContractType = z.infer<typeof contractTypeSchema>
export type ContractStatus = z.infer<typeof contractStatusSchema>
export type ContractListQuery = z.infer<typeof contractListQuerySchema>
export type PublicContractListQuery = z.infer<typeof publicContractListQuerySchema>
export type CreateContractInput = z.infer<typeof createContractSchema>
export type UpdateContractInput = z.infer<typeof updateContractSchema>
export type CreateContractDocumentInput = z.infer<typeof createContractDocumentSchema>
