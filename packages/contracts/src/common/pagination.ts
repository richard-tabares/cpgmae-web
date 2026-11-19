import { z } from 'zod'

export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    cursor: z.string().min(1).optional(),
  })
  .strict()

export const paginationMetaSchema = z
  .object({
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1).max(MAX_PAGE_SIZE),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
    nextCursor: z.string().min(1).nullable().optional(),
  })
  .superRefine((meta, context) => {
    const expected = meta.total === 0 ? 0 : Math.ceil(meta.total / meta.pageSize)
    if (meta.totalPages !== expected) {
      context.addIssue({
        code: 'custom',
        message: 'totalPages no corresponde a total y pageSize',
        path: ['totalPages'],
      })
    }
  })

export type PaginationQuery = z.infer<typeof paginationQuerySchema>
export type PaginationMeta = z.infer<typeof paginationMetaSchema>
