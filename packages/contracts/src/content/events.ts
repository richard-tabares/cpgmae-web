import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from './shared.js'

export const eventPeriodSchema = z.enum(['all', 'upcoming', 'past'])
export const eventStatusSchema = z.enum(['upcoming', 'ongoing', 'past'])

const httpUrlSchema = z
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'Usa una URL HTTP o HTTPS.')

export const eventSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  descriptionHtml: z.string().nullable(),
  descriptionText: z.string().nullable(),
  startAt: isoDateTimeSchema,
  endAt: isoDateTimeSchema.nullable(),
  allDay: z.boolean(),
  location: z.string().nullable(),
  virtualUrl: z.string().nullable(),
  coverMediaId: uuidSchema.nullable(),
  status: eventStatusSchema,
  url: z.string().min(1),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const eventListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    period: eventPeriodSchema.optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicEventListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    period: eventPeriodSchema.optional(),
  })
  .strict()

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    slug: slugSchema,
    descriptionHtml: z.string().trim().max(100_000).optional(),
    startAt: isoDateTimeSchema,
    endAt: isoDateTimeSchema.nullable().optional(),
    allDay: z.boolean().default(false),
    location: z.string().trim().max(300).optional(),
    virtualUrl: httpUrlSchema.optional(),
    coverMediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    descriptionHtml: z.string().trim().max(100_000).nullable().optional(),
    startAt: isoDateTimeSchema.optional(),
    endAt: isoDateTimeSchema.nullable().optional(),
    allDay: z.boolean().optional(),
    location: z.string().trim().max(300).nullable().optional(),
    virtualUrl: httpUrlSchema.nullable().optional(),
    coverMediaId: uuidSchema.nullable().optional(),
  })
  .strict()

export const eventResponseSchema = createItemEnvelopeSchema(eventSchema)
export const eventListResponseSchema = createListEnvelopeSchema(eventSchema)

export type EventPeriod = z.infer<typeof eventPeriodSchema>
export type EventStatus = z.infer<typeof eventStatusSchema>
export type Event = z.infer<typeof eventSchema>
export type EventListQuery = z.infer<typeof eventListQuerySchema>
export type PublicEventListQuery = z.infer<typeof publicEventListQuerySchema>
export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
