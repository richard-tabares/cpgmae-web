import { z } from 'zod'

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.')

export const booleanQuerySchema = z.preprocess((value) => {
  if (value === 'true') return true
  if (value === 'false') return false
  return value
}, z.boolean().optional())

export const contentStatusSchema = z.enum(['published', 'scheduled'])
export type ContentStatus = z.infer<typeof contentStatusSchema>
