import { z } from 'zod'
import type { PaginationMeta } from './pagination.js'
import { paginationMetaSchema } from './pagination.js'

export const emptyMetaSchema = z.object({})

export const createEnvelopeSchema = <T, M>(dataSchema: z.ZodType<T>, metaSchema: z.ZodType<M>) =>
  z.object({ data: dataSchema, meta: metaSchema })

export const createItemEnvelopeSchema = <T>(dataSchema: z.ZodType<T>) =>
  createEnvelopeSchema(dataSchema, emptyMetaSchema)

export const createListEnvelopeSchema = <T>(itemSchema: z.ZodType<T>) =>
  createEnvelopeSchema(z.array(itemSchema), paginationMetaSchema)

export type ApiResponse<T, M = Record<string, never>> = { data: T; meta: M }
export type ListResponse<T> = ApiResponse<T[], PaginationMeta>
