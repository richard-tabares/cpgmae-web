import { z } from 'zod'
import {
  createEnvelopeSchema,
  createItemEnvelopeSchema,
  createListEnvelopeSchema,
  emptyMetaSchema,
} from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const PQRSD_TYPES = [
  'peticion',
  'queja',
  'reclamo',
  'solicitud_informacion',
  'denuncia',
  'sugerencia',
] as const

export const PQRSD_STATUSES = [
  'radicada',
  'asignada',
  'en_tramite',
  'respondida',
  'cerrada',
  'vencida',
] as const

export const pqrsdTypeSchema = z.enum(PQRSD_TYPES)
export const pqrsdStatusSchema = z.enum(PQRSD_STATUSES)

const optionalText = (max: number) =>
  z.preprocess((value) => {
    if (typeof value !== 'string') return value
    const trimmed = value.trim()
    return trimmed.length === 0 ? undefined : trimmed
  }, z.string().max(max).optional())

const formBoolean = z.preprocess((value) => {
  if (value === true || value === 'true' || value === '1') return true
  if (value === false || value === 'false' || value === '0') return false
  return value
}, z.boolean())

const requiredConsent = z.preprocess((value) => {
  if (value === true || value === 'true' || value === '1') return true
  return value
}, z.literal(true))

export const pqrsdSubmissionSchema = z
  .object({
    type: pqrsdTypeSchema,
    isAnonymous: formBoolean.default(false),
    requesterName: optionalText(150),
    requesterDocumentType: optionalText(20),
    requesterDocumentNumber: optionalText(40),
    requesterEmail: z.preprocess((value) => {
      if (typeof value !== 'string') return value
      const trimmed = value.trim()
      return trimmed.length === 0 ? undefined : trimmed
    }, z.email().optional()),
    requesterPhone: optionalText(30),
    requesterAddress: optionalText(200),
    subject: z.string().trim().min(5).max(150),
    body: z.string().trim().min(20).max(5_000),
    consent: requiredConsent,
  })
  .strict()
  .superRefine((input, context) => {
    if (input.isAnonymous) {
      const personalFields = [
        'requesterName',
        'requesterDocumentType',
        'requesterDocumentNumber',
        'requesterEmail',
        'requesterPhone',
        'requesterAddress',
      ] as const

      for (const field of personalFields) {
        if (input[field] !== undefined) {
          context.addIssue({
            code: 'custom',
            path: [field],
            message: 'Una radicación anónima no puede incluir datos personales.',
          })
        }
      }
      return
    }

    if (input.requesterName === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['requesterName'],
        message: 'El nombre es obligatorio para radicaciones identificadas.',
      })
    }
    if (input.requesterEmail === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['requesterEmail'],
        message: 'El correo es obligatorio para radicaciones identificadas.',
      })
    }
  })

export const pqrsdReceiptSchema = z.object({
  radicado: z.string().min(1),
  consultCode: z.string().min(1),
  dueAt: isoDateTimeSchema,
  status: pqrsdStatusSchema,
})

export const pqrsdLookupQuerySchema = z
  .object({
    code: optionalText(64),
  })
  .strict()

export const pqrsdPublicAttachmentSchema = z.object({
  id: uuidSchema,
  originalName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  createdAt: isoDateTimeSchema,
})

export const pqrsdPublicMessageSchema = z.object({
  id: uuidSchema,
  direction: z.enum(['inbound', 'outbound']),
  body: z.string(),
  createdAt: isoDateTimeSchema,
})

export const pqrsdPublicHistorySchema = z.object({
  fromStatus: pqrsdStatusSchema.nullable(),
  toStatus: pqrsdStatusSchema,
  changedAt: isoDateTimeSchema,
})

export const pqrsdPublicRequestSchema = z.object({
  radicado: z.string().min(1),
  type: pqrsdTypeSchema,
  subject: z.string(),
  status: pqrsdStatusSchema,
  receivedAt: isoDateTimeSchema,
  dueAt: isoDateTimeSchema,
  respondedAt: isoDateTimeSchema.nullable(),
  closedAt: isoDateTimeSchema.nullable(),
  response: pqrsdPublicMessageSchema.nullable(),
  messages: z.array(pqrsdPublicMessageSchema),
  history: z.array(pqrsdPublicHistorySchema),
  attachments: z.array(pqrsdPublicAttachmentSchema),
})

export const pqrsdCreateSchema = pqrsdSubmissionSchema
export const pqrsdConsultSchema = pqrsdPublicRequestSchema
export const pqrsdReceiptResponseSchema = createItemEnvelopeSchema(pqrsdReceiptSchema)
export const pqrsdPublicResponseSchema = createItemEnvelopeSchema(pqrsdPublicRequestSchema)
export const pqrsdAttachmentListResponseSchema = createListEnvelopeSchema(
  pqrsdPublicAttachmentSchema,
)

export type PqrsdType = z.infer<typeof pqrsdTypeSchema>
export type PqrsdStatus = z.infer<typeof pqrsdStatusSchema>
export type PqrsdCreate = z.infer<typeof pqrsdCreateSchema>
export type PqrsdConsult = z.infer<typeof pqrsdConsultSchema>
export type PqrsdSubmission = z.infer<typeof pqrsdSubmissionSchema>
export type PqrsdReceipt = z.infer<typeof pqrsdReceiptSchema>
export type PqrsdLookupQuery = z.infer<typeof pqrsdLookupQuerySchema>
export type PqrsdPublicAttachment = z.infer<typeof pqrsdPublicAttachmentSchema>
export type PqrsdPublicMessage = z.infer<typeof pqrsdPublicMessageSchema>
export type PqrsdPublicHistory = z.infer<typeof pqrsdPublicHistorySchema>
export type PqrsdPublicRequest = z.infer<typeof pqrsdPublicRequestSchema>

const PQRSD_ADMIN_TARGET_STATUSES = ['asignada', 'en_tramite', 'respondida', 'cerrada'] as const

function toIsoQueryDate(value: string, endOfDay: boolean): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
  }
  return new Date(value).toISOString()
}

const queryDateFromSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Fecha inválida.')
  .transform((value) => toIsoQueryDate(value, false))

const queryDateToSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Fecha inválida.')
  .transform((value) => toIsoQueryDate(value, true))

const adminStatusQuerySchema = pqrsdStatusSchema.optional()

export const pqrsdAdminUserRefSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
})

export const pqrsdAdminAssigneeSchema = pqrsdAdminUserRefSchema.extend({
  email: z.email(),
})

export const pqrsdAdminListItemSchema = z.object({
  id: uuidSchema,
  radicado: z.string().min(1),
  type: pqrsdTypeSchema,
  subject: z.string(),
  status: pqrsdStatusSchema,
  effectiveStatus: pqrsdStatusSchema,
  isAnonymous: z.boolean(),
  assignedToId: uuidSchema.nullable(),
  assignedTo: pqrsdAdminUserRefSchema.nullable(),
  assignedAt: isoDateTimeSchema.nullable(),
  receivedAt: isoDateTimeSchema,
  dueAt: isoDateTimeSchema,
  extendedDueAt: isoDateTimeSchema.nullable(),
  effectiveDueAt: isoDateTimeSchema,
  respondedAt: isoDateTimeSchema.nullable(),
  closedAt: isoDateTimeSchema.nullable(),
  extensionCount: z.number().int().min(0).max(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const pqrsdAdminMessageSchema = pqrsdPublicMessageSchema.extend({
  visibility: z.enum(['public', 'internal']),
  authorUserId: uuidSchema.nullable(),
  authorName: z.string().nullable(),
})

export const pqrsdAdminHistorySchema = pqrsdPublicHistorySchema.extend({
  id: uuidSchema,
  changedBy: uuidSchema.nullable(),
  reason: z.string().nullable(),
})

export const pqrsdAdminAssignmentSchema = z.object({
  id: uuidSchema,
  assignedTo: pqrsdAdminUserRefSchema,
  assignedBy: pqrsdAdminUserRefSchema.nullable(),
  assignedAt: isoDateTimeSchema,
  dueAt: isoDateTimeSchema.nullable(),
})

export const pqrsdAdminAttachmentSchema = pqrsdPublicAttachmentSchema.extend({
  visibility: z.enum(['public', 'internal']),
})

export const pqrsdAdminDetailSchema = pqrsdAdminListItemSchema.extend({
  requesterName: z.string().nullable(),
  requesterDocumentType: z.string().nullable(),
  requesterDocumentNumber: z.string().nullable(),
  requesterEmail: z.string().nullable(),
  requesterPhone: z.string().nullable(),
  requesterAddress: z.string().nullable(),
  responseChannel: z.string().nullable(),
  body: z.string(),
  extensionReason: z.string().nullable(),
  messages: z.array(pqrsdAdminMessageSchema),
  history: z.array(pqrsdAdminHistorySchema),
  assignments: z.array(pqrsdAdminAssignmentSchema),
  attachments: z.array(pqrsdAdminAttachmentSchema),
})

export const pqrsdAdminListQuerySchema = paginationQuerySchema
  .extend({
    status: adminStatusQuerySchema,
    type: pqrsdTypeSchema.optional(),
    assignedTo: uuidSchema.optional(),
    dueBefore: queryDateToSchema.optional(),
    from: queryDateFromSchema.optional(),
    to: queryDateToSchema.optional(),
    q: z.string().trim().min(1).max(150).optional(),
  })
  .strict()

export const pqrsdAdminExportQuerySchema = z
  .object({
    status: adminStatusQuerySchema,
    type: pqrsdTypeSchema.optional(),
    assignedTo: uuidSchema.optional(),
    dueBefore: queryDateToSchema.optional(),
    from: queryDateFromSchema.optional(),
    to: queryDateToSchema.optional(),
    q: z.string().trim().min(1).max(150).optional(),
  })
  .strict()

export const pqrsdAssignInputSchema = z
  .object({
    assignedTo: uuidSchema.optional(),
    userId: uuidSchema.optional(),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if ((input.assignedTo === undefined) === (input.userId === undefined)) {
      context.addIssue({
        code: 'custom',
        message: 'Debes indicar exactamente un responsable.',
        path: ['assignedTo'],
      })
    }
  })

export const pqrsdAdminMessageInputSchema = z
  .object({
    visibility: z.enum(['public', 'internal']).default('public'),
    body: z.string().trim().min(1).max(5_000),
  })
  .strict()

export const pqrsdStatusChangeInputSchema = z
  .object({
    status: z.enum(PQRSD_ADMIN_TARGET_STATUSES),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()

export const pqrsdExtensionInputSchema = z
  .object({
    days: z.number().int().min(1).max(15),
    reason: z.string().trim().min(10).max(500),
  })
  .strict()

export const pqrsdReportQuerySchema = z
  .object({
    from: queryDateFromSchema.optional(),
    to: queryDateToSchema.optional(),
    period: z
      .string()
      .trim()
      .regex(/^\d{4}-Q[1-4]$/, 'El periodo debe tener el formato YYYY-QN.')
      .optional(),
  })
  .strict()

export const pqrsdReportSchema = z.object({
  from: isoDateTimeSchema,
  to: isoDateTimeSchema,
  period: z.string().nullable(),
  totals: z.object({
    total: z.number().int().min(0),
    byType: z.record(z.string(), z.number().int().min(0)),
    byStatus: z.record(z.string(), z.number().int().min(0)),
    overdue: z.number().int().min(0),
  }),
  averageBusinessDays: z.number().min(0).nullable(),
  generatedAt: isoDateTimeSchema,
})

export const pqrsdAdminListResponseSchema = createListEnvelopeSchema(pqrsdAdminListItemSchema)
export const pqrsdAdminDetailResponseSchema = createItemEnvelopeSchema(pqrsdAdminDetailSchema)
export const pqrsdAdminMessageResponseSchema = createItemEnvelopeSchema(pqrsdAdminMessageSchema)
export const pqrsdAdminAssigneeListResponseSchema = createEnvelopeSchema(
  z.array(pqrsdAdminAssigneeSchema),
  emptyMetaSchema,
)
export const pqrsdReportResponseSchema = createItemEnvelopeSchema(pqrsdReportSchema)

export type PqrsdAdminUserRef = z.infer<typeof pqrsdAdminUserRefSchema>
export type PqrsdAdminAssignee = z.infer<typeof pqrsdAdminAssigneeSchema>
export type PqrsdAdminListItem = z.infer<typeof pqrsdAdminListItemSchema>
export type PqrsdAdminDetail = z.infer<typeof pqrsdAdminDetailSchema>
export type PqrsdAdminMessage = z.infer<typeof pqrsdAdminMessageSchema>
export type PqrsdAdminListQuery = z.infer<typeof pqrsdAdminListQuerySchema>
export type PqrsdAdminExportQuery = z.infer<typeof pqrsdAdminExportQuerySchema>
export type PqrsdAssignInput = z.infer<typeof pqrsdAssignInputSchema>
export type PqrsdAdminMessageInput = z.infer<typeof pqrsdAdminMessageInputSchema>
export type PqrsdStatusChangeInput = z.infer<typeof pqrsdStatusChangeInputSchema>
export type PqrsdExtensionInput = z.infer<typeof pqrsdExtensionInputSchema>
export type PqrsdReportQuery = z.infer<typeof pqrsdReportQuerySchema>
export type PqrsdReport = z.infer<typeof pqrsdReportSchema>
