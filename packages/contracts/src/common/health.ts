import { z } from 'zod'
import { createItemEnvelopeSchema } from './envelope.js'
import { isoDateTimeSchema } from './primitives.js'

export const healthDataSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('cpgmae-api'),
  version: z.string().min(1),
  uptimeSeconds: z.number().int().nonnegative(),
  timestamp: isoDateTimeSchema,
})

export const healthResponseSchema = createItemEnvelopeSchema(healthDataSchema)

export const readinessCheckSchema = z.object({
  status: z.literal('ok'),
  latencyMs: z.number().int().nonnegative(),
})

export const readinessChecksSchema = z
  .object({ database: readinessCheckSchema })
  .catchall(readinessCheckSchema)

export const readinessDataSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('cpgmae-api'),
  version: z.string().min(1),
  timestamp: isoDateTimeSchema,
  checks: readinessChecksSchema,
})

export const readinessResponseSchema = createItemEnvelopeSchema(readinessDataSchema)

export type HealthData = z.infer<typeof healthDataSchema>
export type HealthResponse = z.infer<typeof healthResponseSchema>
export type ReadinessCheck = z.infer<typeof readinessCheckSchema>
export type ReadinessData = z.infer<typeof readinessDataSchema>
export type ReadinessResponse = z.infer<typeof readinessResponseSchema>
