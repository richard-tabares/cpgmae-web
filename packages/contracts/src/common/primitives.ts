import { z } from 'zod'

export const uuidSchema = z.uuid()
export const isoDateTimeSchema = z.iso.datetime()

export type Uuid = z.infer<typeof uuidSchema>
export type IsoDateTime = z.infer<typeof isoDateTimeSchema>
