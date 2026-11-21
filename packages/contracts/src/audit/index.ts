import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const auditEventSchema = z.object({
  id: uuidSchema,
  actorUserId: uuidSchema.nullable(),
  action: z.string().min(1),
  entityType: z.string().min(1),
  entityId: z.string().nullable(),
  before: z.record(z.string(), z.unknown()).nullable(),
  after: z.record(z.string(), z.unknown()).nullable(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  requestId: z.string().nullable(),
  createdAt: isoDateTimeSchema,
})

export const auditListQuerySchema = paginationQuerySchema
  .extend({
    actorUserId: uuidSchema.optional(),
    action: z.string().trim().min(1).max(120).optional(),
    entityType: z.string().trim().min(1).max(120).optional(),
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
  })
  .strict()

export const auditEventResponseSchema = createItemEnvelopeSchema(auditEventSchema)
export const auditListResponseSchema = createListEnvelopeSchema(auditEventSchema)

export type AuditEvent = z.infer<typeof auditEventSchema>
export type AuditListQuery = z.infer<typeof auditListQuerySchema>
