import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.')

export const permissionKeySchema = z
  .string()
  .trim()
  .min(3)
  .max(120)
  .regex(/^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/, 'Usa el formato recurso:acción.')

export const roleSchema = z.object({
  id: uuidSchema,
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable(),
  isSystem: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const permissionSchema = z.object({
  id: uuidSchema,
  key: z.string().min(1),
  resource: z.string().min(1),
  action: z.string().min(1),
  description: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const roleListQuerySchema = paginationQuerySchema
  .extend({ q: z.string().trim().min(1).max(120).optional() })
  .strict()

export const permissionListQuerySchema = paginationQuerySchema
  .extend({ q: z.string().trim().min(1).max(120).optional() })
  .strict()

export const createRoleSchema = z
  .object({
    slug: slugSchema,
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
  })
  .strict()

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

export const assignPermissionsSchema = z.object({ permissionIds: z.array(uuidSchema) }).strict()

export const createPermissionSchema = z
  .object({
    key: permissionKeySchema,
    description: z.string().trim().max(500).optional(),
  })
  .strict()

export const updatePermissionSchema = z
  .object({ description: z.string().trim().max(500).nullable().optional() })
  .strict()

export const roleResponseSchema = createItemEnvelopeSchema(roleSchema)
export const roleListResponseSchema = createListEnvelopeSchema(roleSchema)
export const rolePermissionsResponseSchema = createItemEnvelopeSchema(z.array(permissionSchema))
export const permissionResponseSchema = createItemEnvelopeSchema(permissionSchema)
export const permissionListResponseSchema = createListEnvelopeSchema(permissionSchema)

export type Role = z.infer<typeof roleSchema>
export type Permission = z.infer<typeof permissionSchema>
export type RoleListQuery = z.infer<typeof roleListQuerySchema>
export type PermissionListQuery = z.infer<typeof permissionListQuerySchema>
export type CreateRoleInput = z.infer<typeof createRoleSchema>
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>
export type AssignPermissionsInput = z.infer<typeof assignPermissionsSchema>
export type CreatePermissionInput = z.infer<typeof createPermissionSchema>
export type UpdatePermissionInput = z.infer<typeof updatePermissionSchema>
