import { z } from 'zod'

const emailBase = {
  to: z.email(),
  dedupeKey: z.string().min(1),
  replyTo: z.email().optional(),
}

export const emailJobSchema = z.discriminatedUnion('template', [
  z.object({
    ...emailBase,
    template: z.literal('pqrsd.received'),
    data: z.object({
      requesterName: z.string().optional(),
      radicado: z.string().min(1),
      consultCode: z.string().min(1),
      dueAt: z.string().min(1),
      consultUrl: z.url(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('pqrsd.response'),
    data: z.object({
      requesterName: z.string().optional(),
      radicado: z.string().min(1),
      statusUrl: z.url(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('pqrsd.extension'),
    data: z.object({
      requesterName: z.string().optional(),
      radicado: z.string().min(1),
      dueAt: z.string().min(1),
      statusUrl: z.url(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('pqrsd.overdue'),
    data: z.object({
      radicado: z.string().min(1),
      type: z.string().min(1),
      dueAt: z.string().min(1),
      assignedTo: z.string().optional(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('user.reset_password'),
    data: z.object({
      name: z.string().min(1),
      url: z.url(),
      expiresInMinutes: z.number().int().positive(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('user.verify_email'),
    data: z.object({
      name: z.string().min(1),
      url: z.url(),
    }),
  }),
  z.object({
    ...emailBase,
    template: z.literal('system.alert'),
    data: z.object({ message: z.string().min(1) }),
  }),
])

export type EmailJobPayload = z.infer<typeof emailJobSchema>

export const contentRevalidateJobSchema = z.object({
  paths: z.array(z.string().min(1)).min(1),
})

export type ContentRevalidateJobPayload = z.infer<typeof contentRevalidateJobSchema>
