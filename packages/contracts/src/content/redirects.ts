import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from './shared.js'

export const redirectStatusCodeSchema = z.union([z.literal(301), z.literal(302), z.literal(308)])

export const redirectSourceSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((value) => value.startsWith('/') && !value.startsWith('//'), 'Usa una ruta interna.')

export const redirectDestinationSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(
    (value) => value.startsWith('/') || /^https?:\/\/[^/\s]+/i.test(value),
    'Usa una ruta interna o una URL HTTP/HTTPS.',
  )

export const redirectSchema = z.object({
  id: uuidSchema,
  fromPath: z.string().min(1),
  toPath: z.string().min(1),
  statusCode: redirectStatusCodeSchema,
  reason: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const redirectListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const createRedirectSchema = z
  .object({
    fromPath: redirectSourceSchema,
    toPath: redirectDestinationSchema,
    statusCode: redirectStatusCodeSchema.default(301),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()

export const updateRedirectSchema = z
  .object({
    fromPath: redirectSourceSchema.optional(),
    toPath: redirectDestinationSchema.optional(),
    statusCode: redirectStatusCodeSchema.optional(),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

export const publicRedirectQuerySchema = z
  .object({ path: redirectSourceSchema })
  .strict()

export const publicRedirectSchema = z.object({
  fromPath: z.string().min(1),
  toPath: z.string().min(1),
  statusCode: redirectStatusCodeSchema,
})

export const redirectResponseSchema = createItemEnvelopeSchema(redirectSchema)
export const redirectListResponseSchema = createListEnvelopeSchema(redirectSchema)
export const publicRedirectResponseSchema = createItemEnvelopeSchema(publicRedirectSchema)

export type RedirectStatusCode = z.infer<typeof redirectStatusCodeSchema>
export type Redirect = z.infer<typeof redirectSchema>
export type PublicRedirect = z.infer<typeof publicRedirectSchema>
export type RedirectListQuery = z.infer<typeof redirectListQuerySchema>
export type CreateRedirectInput = z.infer<typeof createRedirectSchema>
export type UpdateRedirectInput = z.infer<typeof updateRedirectSchema>
