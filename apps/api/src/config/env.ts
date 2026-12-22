import { z } from 'zod'
import { loadUploadDir } from '../storage/upload-dir.js'

const trustProxySchema = z
  .string()
  .default('false')
  .transform((value) => {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true') return true
    if (normalized === 'false') return false
    if (/^\d+$/.test(normalized)) return Number(normalized)
    return value.trim()
  })

const positiveIntegerSchema = z.coerce.number().int().positive()

function optionalEnv<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => {
    if (typeof value === 'string' && value.trim().length === 0) return undefined
    return value
  }, schema.optional())
}

const databaseUrlSchema = z
  .string()
  .min(1)
  .refine((value) => {
    try {
      const url = new URL(value)
      return url.protocol === 'postgres:' || url.protocol === 'postgresql:'
    } catch {
      return false
    }
  }, 'Debe ser una URL de PostgreSQL válida.')

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    APP_VERSION: z.string().min(1).default('0.0.0'),
    TRUST_PROXY: trustProxySchema,
    DATABASE_URL: databaseUrlSchema,
    BETTER_AUTH_SECRET: z.string().min(32, 'Debe tener al menos 32 caracteres.'),
    BETTER_AUTH_URL: z.url().default('http://localhost:3001'),
    BETTER_AUTH_TRUSTED_ORIGINS: z.string().default('http://localhost:3000'),
    RESEND_API_KEY: optionalEnv(z.string().min(1)),
    RESEND_FROM: optionalEnv(z.string().min(1)),
    ADMIN_ALERT_EMAIL: optionalEnv(z.email()),
    APP_PUBLIC_URL: optionalEnv(z.url()),
    REVALIDATE_URL: optionalEnv(z.url()),
    REVALIDATE_SECRET: optionalEnv(z.string().min(16)),
    SECURITY_API_RATE_LIMIT_WINDOW_MS: positiveIntegerSchema.default(60_000),
    SECURITY_API_RATE_LIMIT_MAX: positiveIntegerSchema.default(100),
    SECURITY_AUTH_RATE_LIMIT_WINDOW_MS: positiveIntegerSchema.default(15 * 60_000),
    SECURITY_AUTH_RATE_LIMIT_MAX: positiveIntegerSchema.default(20),
    SECURITY_LOGIN_RATE_LIMIT_WINDOW_MS: positiveIntegerSchema.default(15 * 60_000),
    SECURITY_LOGIN_RATE_LIMIT_MAX: positiveIntegerSchema.default(5),
  })
  .superRefine((data, context) => {
    if (data.NODE_ENV === 'production') {
      if (data.RESEND_API_KEY === undefined) {
        context.addIssue({
          code: 'custom',
          path: ['RESEND_API_KEY'],
          message: 'Es obligatoria en producción.',
        })
      }
      if (data.RESEND_FROM === undefined) {
        context.addIssue({
          code: 'custom',
          path: ['RESEND_FROM'],
          message: 'Es obligatoria en producción.',
        })
      }
    }

    if (data.RESEND_API_KEY !== undefined && data.RESEND_FROM === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['RESEND_FROM'],
        message: 'Es obligatoria cuando RESEND_API_KEY está configurada.',
      })
    }

    if (data.REVALIDATE_URL !== undefined && data.REVALIDATE_SECRET === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['REVALIDATE_SECRET'],
        message: 'Es obligatoria cuando REVALIDATE_URL está configurada.',
      })
    }
  })

export type Env = z.infer<typeof envSchema> & {
  UPLOAD_DIR: string
  APP_PUBLIC_URL: string
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'config'}: ${issue.message}`)
      .join('; ')
    throw new Error(`Configuración de entorno inválida: ${issues}`)
  }

  let uploadDir: string

  try {
    uploadDir = loadUploadDir({ ...source, NODE_ENV: result.data.NODE_ENV })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'UPLOAD_DIR inválido.'
    throw new Error(`Configuración de entorno inválida: ${message}`)
  }

  return {
    ...result.data,
    UPLOAD_DIR: uploadDir,
    APP_PUBLIC_URL: result.data.APP_PUBLIC_URL ?? result.data.BETTER_AUTH_URL,
  }
}
