import { z } from 'zod'

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'PAYLOAD_TOO_LARGE',
  'RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const

export const errorCodeSchema = z.enum(ERROR_CODES)

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string().min(1),
  details: z.unknown().optional(),
  requestId: z.string().min(1),
})

export const validationIssueSchema = z.object({
  path: z.string(),
  message: z.string().min(1),
})

export const validationErrorDetailsSchema = z.object({
  issues: z.array(validationIssueSchema).min(1),
})

export const errorResponseSchema = z.object({ error: apiErrorSchema })

export const HTTP_STATUS_BY_ERROR_CODE = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const satisfies Record<z.infer<typeof errorCodeSchema>, number>

export type ErrorCode = z.infer<typeof errorCodeSchema>
export type ValidationIssue = z.infer<typeof validationIssueSchema>
export type ValidationErrorDetails = z.infer<typeof validationErrorDetailsSchema>
export type ApiErrorPayload = z.infer<typeof apiErrorSchema>
export type ErrorResponse = z.infer<typeof errorResponseSchema>
