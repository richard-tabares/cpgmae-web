import { z } from 'zod'
import { createItemEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema } from '../common/primitives.js'

export const sitemapEntrySchema = z.object({
  loc: z.string().min(1),
  lastmod: isoDateTimeSchema.nullable(),
})

export const sitemapDataSchema = z.object({
  urls: z.array(sitemapEntrySchema),
})

export const sitemapResponseSchema = createItemEnvelopeSchema(sitemapDataSchema)

export type SitemapEntry = z.infer<typeof sitemapEntrySchema>
export type SitemapData = z.infer<typeof sitemapDataSchema>
