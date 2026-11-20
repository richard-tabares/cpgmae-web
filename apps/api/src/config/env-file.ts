import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { config } from 'dotenv'

export type LoadEnvFileOptions = {
  cwd?: string
  explicitPath?: string
}

export function resolveEnvFilePath(options: LoadEnvFileOptions = {}): string | undefined {
  const { cwd = process.cwd(), explicitPath = process.env.ENV_FILE } = options

  if (explicitPath !== undefined && explicitPath.trim().length > 0) {
    return existsSync(explicitPath) ? explicitPath : undefined
  }

  const candidates = [resolve(cwd, '.env'), resolve(cwd, '../../.env')]
  return candidates.find((candidate) => existsSync(candidate))
}

export function loadEnvFile(options: LoadEnvFileOptions = {}): string | undefined {
  const { explicitPath = process.env.ENV_FILE } = options

  if (explicitPath !== undefined && explicitPath.trim().length > 0 && !existsSync(explicitPath)) {
    throw new Error(`No se encontró el archivo de variables de entorno: ${explicitPath}`)
  }

  const path = resolveEnvFilePath(options)
  if (path === undefined) return undefined

  const result = config({ path, quiet: true })
  if (result.error) {
    throw new Error(`No se pudo cargar el archivo de variables de entorno: ${path}`)
  }

  return path
}
