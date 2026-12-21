import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema } from './shared.js'

export const directoryEntrySchema = z.object({
  id: uuidSchema,
  dependency: z.string().min(1),
  name: z.string().min(1),
  address: z.string().nullable(),
  phone: z.string().min(1),
  email: z.email(),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const directoryEntryListQuerySchema = paginationQuerySchema
  .extend({
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicDirectoryEntryListQuerySchema = paginationQuerySchema.strict()

const phoneSchema = z
  .string()
  .trim()
  .min(7, 'El teléfono debe tener al menos 7 caracteres.')
  .max(30, 'El teléfono no puede superar 30 caracteres.')
  .regex(
    /^[0-9+()\s-]+$/,
    'El teléfono solo permite dígitos, +, espacios, guiones y paréntesis.',
  )

export const createDirectoryEntrySchema = z
  .object({
    dependency: z.string().trim().min(1, 'La dependencia es obligatoria.').max(200),
    name: z.string().trim().min(1, 'El nombre es obligatorio.').max(200),
    address: z.string().trim().max(300).nullable().optional(),
    phone: phoneSchema,
    email: z.email('Escribe un correo válido.').max(254),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const updateDirectoryEntrySchema = z
  .object({
    dependency: z.string().trim().min(1, 'La dependencia es obligatoria.').max(200).optional(),
    name: z.string().trim().min(1, 'El nombre es obligatorio.').max(200).optional(),
    address: z.string().trim().max(300).nullable().optional(),
    phone: phoneSchema.optional(),
    email: z.email('Escribe un correo válido.').max(254).optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

export const reorderDirectoryEntriesSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: uuidSchema,
            position: z.number().int().min(0),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()

export const directoryEntryResponseSchema = createItemEnvelopeSchema(directoryEntrySchema)
export const directoryEntryListResponseSchema = createListEnvelopeSchema(directoryEntrySchema)

export type DirectoryEntry = z.infer<typeof directoryEntrySchema>
export type DirectoryEntryListQuery = z.infer<typeof directoryEntryListQuerySchema>
export type PublicDirectoryEntryListQuery = z.infer<typeof publicDirectoryEntryListQuerySchema>
export type CreateDirectoryEntryInput = z.infer<typeof createDirectoryEntrySchema>
export type UpdateDirectoryEntryInput = z.infer<typeof updateDirectoryEntrySchema>
export type ReorderDirectoryEntriesInput = z.infer<typeof reorderDirectoryEntriesSchema>
