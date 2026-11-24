import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from '../content/shared.js'
import { dateOnlySchema, httpUrlSchema } from './shared.js'

export const datasetResourceSchema = z.object({
  id: uuidSchema,
  datasetId: uuidSchema,
  name: z.string().min(1),
  format: z.string().min(1),
  mediaId: uuidSchema.nullable(),
  url: z.string().nullable(),
  mediaOriginalName: z.string().nullable(),
  mediaMimeType: z.string().nullable(),
  mediaSizeBytes: z.number().int().positive().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const datasetSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().nullable(),
  formats: z.array(z.string()),
  license: z.string().min(1),
  datosGovUrl: z.string().nullable(),
  publicationDate: dateOnlySchema.nullable(),
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const datasetDetailSchema = datasetSchema.extend({
  resources: z.array(datasetResourceSchema),
})

export const datasetListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    format: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicDatasetListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    format: z.string().trim().min(1).max(40).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
  })
  .strict()

export const createDatasetSchema = z
  .object({
    name: z.string().trim().min(1).max(300),
    slug: slugSchema,
    description: z.string().trim().max(3000).optional(),
    formats: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
    license: z.string().trim().min(1).max(120),
    datosGovUrl: httpUrlSchema.optional(),
    publicationDate: dateOnlySchema.optional(),
  })
  .strict()

export const updateDatasetSchema = z
  .object({
    name: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(3000).nullable().optional(),
    formats: z.array(z.string().trim().min(1).max(40)).min(1).max(20).optional(),
    license: z.string().trim().min(1).max(120).optional(),
    datosGovUrl: httpUrlSchema.nullable().optional(),
    publicationDate: dateOnlySchema.nullable().optional(),
  })
  .strict()

export const createDatasetResourceSchema = z
  .object({
    name: z.string().trim().min(1).max(300),
    format: z.string().trim().min(1).max(40),
    mediaId: uuidSchema.nullable().optional(),
    url: httpUrlSchema.nullable().optional(),
  })
  .strict()
  .refine((value) => value.mediaId != null || value.url != null, {
    message: 'El recurso debe tener archivo o enlace.',
    path: ['mediaId'],
  })

export const updateDatasetResourceSchema = z
  .object({
    id: uuidSchema.optional(),
    name: z.string().trim().min(1).max(300).optional(),
    format: z.string().trim().min(1).max(40).optional(),
    mediaId: uuidSchema.nullable().optional(),
    url: httpUrlSchema.nullable().optional(),
  })
  .strict()

export const deleteDatasetResourceSchema = z.object({ id: uuidSchema }).strict()

export const datasetResponseSchema = createItemEnvelopeSchema(datasetDetailSchema)
export const datasetListResponseSchema = createListEnvelopeSchema(datasetSchema)
export const datasetResourceResponseSchema = createItemEnvelopeSchema(datasetResourceSchema)

export type Dataset = z.infer<typeof datasetSchema>
export type DatasetDetail = z.infer<typeof datasetDetailSchema>
export type DatasetResource = z.infer<typeof datasetResourceSchema>
export type DatasetListQuery = z.infer<typeof datasetListQuerySchema>
export type PublicDatasetListQuery = z.infer<typeof publicDatasetListQuerySchema>
export type CreateDatasetInput = z.infer<typeof createDatasetSchema>
export type UpdateDatasetInput = z.infer<typeof updateDatasetSchema>
export type CreateDatasetResourceInput = z.infer<typeof createDatasetResourceSchema>
export type UpdateDatasetResourceInput = z.infer<typeof updateDatasetResourceSchema>
