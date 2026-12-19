import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

const emptyOrHttpUrlSchema = z.union([
  z.literal(''),
  z.url().refine((value) => /^https?:\/\//i.test(value), 'Usa una URL HTTP o HTTPS.'),
])

const socialLinksSettingSchema = z
  .object({
    facebook: emptyOrHttpUrlSchema,
    instagram: emptyOrHttpUrlSchema,
    linkedin: emptyOrHttpUrlSchema,
    youtube: emptyOrHttpUrlSchema,
    twitter: emptyOrHttpUrlSchema,
  })
  .strict()

export const SETTING_VALUE_SCHEMAS = {
  'site.name': z.string().trim().min(1).max(200),
  'site.contact.email': z.union([z.literal(''), z.email()]),
  'site.contact.phone': z.string().trim().max(50),
  'site.contact.phoneSecondary': z.string().trim().max(50),
  'site.contact.judicialEmail': z.union([z.literal(''), z.email()]),
  'site.contact.schedule': z.string().trim().max(200),
  'site.contact.corruptionLine': z.string().trim().max(100),
  'site.contact.address': z.string().trim().max(500),
  'site.social.links': socialLinksSettingSchema,
  'site.footer.text': z.string().max(2000),
  'site.policies.terms': emptyOrHttpUrlSchema,
  'site.policies.privacy': emptyOrHttpUrlSchema,
  'site.policies.copyright': emptyOrHttpUrlSchema,
  'site.policies.accessibility': emptyOrHttpUrlSchema,
  'site.maintenance.enabled': z.boolean(),
  'pqrsd.retention_years': z.number().int().positive().max(100),
} as const

export const SETTING_KEYS = Object.keys(SETTING_VALUE_SCHEMAS) as [
  keyof typeof SETTING_VALUE_SCHEMAS,
  ...(keyof typeof SETTING_VALUE_SCHEMAS)[],
]

export const settingKeySchema = z.enum(SETTING_KEYS)

export const settingScopeSchema = z.enum(['public', 'private'])

export const settingSchema = z.object({
  id: uuidSchema,
  key: settingKeySchema,
  value: z.unknown(),
  scope: settingScopeSchema,
  description: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const updateSettingSchema = z
  .object({
    value: z
      .unknown()
      .refine((value) => value !== undefined, 'El valor de la configuración es obligatorio.'),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

export const publicSettingsSchema = z.record(z.string(), z.unknown())

export const settingResponseSchema = createItemEnvelopeSchema(settingSchema)
export const settingListResponseSchema = createListEnvelopeSchema(settingSchema)
export const publicSettingsResponseSchema = createItemEnvelopeSchema(publicSettingsSchema)

export type SettingKey = z.infer<typeof settingKeySchema>
export type SettingScope = z.infer<typeof settingScopeSchema>
export type Setting = z.infer<typeof settingSchema>
export type UpdateSettingInput = z.infer<typeof updateSettingSchema>
export type PublicSettings = z.infer<typeof publicSettingsSchema>
