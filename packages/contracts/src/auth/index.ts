import { z } from 'zod'
import { createItemEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const authUserSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  email: z.email(),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
  twoFactorEnabled: z.boolean(),
})

export const authSessionSchema = z.object({
  id: uuidSchema,
  createdAt: isoDateTimeSchema,
  expiresAt: isoDateTimeSchema,
})

export const authMeDataSchema = z.object({
  user: authUserSchema,
  session: authSessionSchema,
  roles: z.array(z.string().min(1)),
  permissions: z.array(z.string().min(1)),
  mfaRequired: z.boolean(),
  mustChangePassword: z.boolean(),
})

export const authMeResponseSchema = createItemEnvelopeSchema(authMeDataSchema)

export type AuthUser = z.infer<typeof authUserSchema>
export type AuthSession = z.infer<typeof authSessionSchema>
export type AuthMeData = z.infer<typeof authMeDataSchema>
export type AuthMeResponse = z.infer<typeof authMeResponseSchema>
