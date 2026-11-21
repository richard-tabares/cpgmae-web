import { z } from 'zod'

const webEnvSchema = z.object({
  API_INTERNAL_URL: z.url(),
  API_PROXY_URL: z.url().optional(),
  SITE_URL: z.url(),
  REVALIDATE_SECRET: z.string().min(16),
})

export type WebEnv = z.infer<typeof webEnvSchema>

let cached: WebEnv | undefined

function defaults(): Record<string, string | undefined> {
  return {
    API_INTERNAL_URL: process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1',
    API_PROXY_URL: process.env.API_PROXY_URL ?? 'http://localhost:3001',
    SITE_URL: process.env.SITE_URL ?? 'http://localhost:3000',
    REVALIDATE_SECRET:
      process.env.REVALIDATE_SECRET ?? 'dev-only-cambia-esta-clave-de-al-menos-32-caracteres',
  }
}

export function getWebEnv(): WebEnv {
  if (cached !== undefined) return cached
  const parsed = webEnvSchema.safeParse(defaults())
  if (!parsed.success) {
    throw new Error(`Configuración web inválida: ${parsed.error.message}`)
  }
  cached = parsed.data
  return cached
}

export function resetWebEnvForTests(): void {
  cached = undefined
}
