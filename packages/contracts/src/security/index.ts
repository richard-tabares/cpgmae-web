import { z } from 'zod'
import { createItemEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema } from '../common/primitives.js'

export const csrfTokenDataSchema = z.object({
  token: z.string().min(1),
  expiresAt: isoDateTimeSchema,
})

export const csrfTokenResponseSchema = createItemEnvelopeSchema(csrfTokenDataSchema)

export type CsrfTokenData = z.infer<typeof csrfTokenDataSchema>
export type CsrfTokenResponse = z.infer<typeof csrfTokenResponseSchema>
