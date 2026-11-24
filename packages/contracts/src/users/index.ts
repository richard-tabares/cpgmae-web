import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const userSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  email: z.email(),
  emailVerified: z.boolean(),
  twoFactorEnabled: z.boolean(),
  mustChangePassword: z.boolean(),
  isActive: z.boolean(),
  roles: z.array(
    z.object({
      id: uuidSchema,
      slug: z.string().min(1),
      name: z.string().min(1),
    }),
  ),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const userListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    isActive: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
  })
  .strict()

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z.email(),
    password: z.string().min(12).max(128),
    roleIds: z
      .array(uuidSchema)
      .min(1, 'Asigna al menos un rol.')
      .default([]),
  })
  .strict()

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()

export const assignRolesSchema = z.object({ roleIds: z.array(uuidSchema) }).strict()

export const createUserDataSchema = z.object({
  user: userSchema,
  temporaryPassword: z.string().min(12),
})

export const userResponseSchema = createItemEnvelopeSchema(userSchema)
export const userListResponseSchema = createListEnvelopeSchema(userSchema)
export const createUserResponseSchema = createItemEnvelopeSchema(createUserDataSchema)

export type User = z.infer<typeof userSchema>
export type UserListQuery = z.infer<typeof userListQuerySchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type AssignRolesInput = z.infer<typeof assignRolesSchema>
export type CreateUserData = z.infer<typeof createUserDataSchema>
