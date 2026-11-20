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

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  APP_VERSION: z.string().min(1).default('0.0.0'),
  TRUST_PROXY: trustProxySchema,
  DATABASE_URL: databaseUrlSchema,
  BETTER_AUTH_SECRET: z.string().min(32, 'Debe tener al menos 32 caracteres.'),
  BETTER_AUTH_URL: z.url().default('http://localhost:3001'),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().default('http://localhost:3000'),
})

export type Env = z.infer<typeof envSchema> & {
  UPLOAD_DIR: string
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

  return { ...result.data, UPLOAD_DIR: uploadDir }
}
