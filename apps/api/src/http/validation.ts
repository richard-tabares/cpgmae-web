import type { z } from 'zod'
import { ValidationError } from './errors/app-error.js'

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)

  if (!result.success) {
    throw new ValidationError(result.error)
  }

  return result.data
}
