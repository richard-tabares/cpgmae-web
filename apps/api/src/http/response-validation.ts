import type { z } from 'zod'
import { AppError } from './errors/app-error.js'

export function validateResponse<T>(
  schema: z.ZodType<T>,
  payload: unknown,
  label = 'respuesta',
): T {
  const result = schema.safeParse(payload)
  if (!result.success) {
    throw new AppError('INTERNAL_ERROR', `La ${label} no cumple el contrato compartido.`, {
      details: {
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }
  return result.data
}
