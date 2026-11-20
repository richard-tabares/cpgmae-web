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

export type HealthData = z.infer<typeof healthDataSchema>
export type HealthResponse = z.infer<typeof healthResponseSchema>
