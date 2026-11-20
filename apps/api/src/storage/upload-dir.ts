import { constants } from 'node:fs'
import { access, chmod, mkdir, realpath, stat } from 'node:fs/promises'
import { isAbsolute, normalize, parse, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const DEFAULT_UPLOAD_DIR = './var/uploads'
export const REPO_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)))

const PUBLIC_DIRECTORIES = [resolve(REPO_ROOT, 'apps/web/public'), resolve(REPO_ROOT, 'web-legacy')]

export type EnsureUploadDirOptions = {
  baseDir?: string
  enforceMode?: boolean
}

export function loadUploadDir(source: NodeJS.ProcessEnv = process.env): string {
  const raw = source.UPLOAD_DIR
  const isProduction = source.NODE_ENV === 'production'

  if (raw === undefined) {
    if (isProduction) {
      throw new Error('UPLOAD_DIR es obligatorio en producción.')
    }

    return DEFAULT_UPLOAD_DIR
  }

  const trimmed = raw.trim()

  if (trimmed.length === 0) {
    throw new Error('UPLOAD_DIR no puede estar vacío.')
  }

  if (isProduction && !isAbsolute(trimmed)) {
    throw new Error('UPLOAD_DIR debe ser una ruta absoluta en producción.')
  }

  return trimmed
}

export function resolveUploadDir(uploadDir: string, baseDir: string = REPO_ROOT): string {
  const trimmed = uploadDir.trim()

  if (trimmed.length === 0) {
    throw new Error('UPLOAD_DIR no puede estar vacío.')
  }

  const absolute = isAbsolute(trimmed) ? normalize(trimmed) : resolve(baseDir, trimmed)
  assertAllowedPath(absolute)
  return absolute
}

export async function ensureUploadDir(
  uploadDir: string,
  options: EnsureUploadDirOptions = {},
): Promise<string> {
  const absolute = resolveUploadDir(uploadDir, options.baseDir)

  try {
    await mkdir(absolute, { recursive: true, mode: 0o750 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw new Error(`No se pudo crear UPLOAD_DIR en ${absolute}: ${messageOf(error)}`, {
        cause: error,
      })
    }
  }

  const stats = await stat(absolute)

  if (!stats.isDirectory()) {
    throw new Error(`UPLOAD_DIR no es un directorio: ${absolute}`)
  }

  const realPath = await realpath(absolute)
  assertAllowedPath(realPath)

  const shouldEnforceMode = options.enforceMode ?? isInsideRepo(realPath)

  if (shouldEnforceMode) {
    try {
      await chmod(realPath, 0o750)
    } catch (error) {
      throw new Error(
        `No se pudieron ajustar los permisos de UPLOAD_DIR en ${realPath}: ${messageOf(error)}`,
        { cause: error },
      )
    }
  }

  try {
    await access(realPath, constants.W_OK | constants.X_OK)
  } catch (error) {
    throw new Error(`UPLOAD_DIR no es escribible: ${realPath}`, { cause: error })
  }

  return absolute
}

function assertAllowedPath(absolute: string): void {
  if (absolute === REPO_ROOT) {
    throw new Error('UPLOAD_DIR no puede ser la raíz del repositorio.')
  }

  if (absolute === parse(absolute).root) {
    throw new Error('UPLOAD_DIR no puede ser la raíz del sistema de archivos.')
  }

  for (const publicDirectory of PUBLIC_DIRECTORIES) {
    if (absolute === publicDirectory || absolute.startsWith(`${publicDirectory}${sep}`)) {
      throw new Error(`UPLOAD_DIR no puede estar dentro de ${publicDirectory}.`)
    }
  }
}

function isInsideRepo(absolute: string): boolean {
  return absolute === REPO_ROOT || absolute.startsWith(`${REPO_ROOT}${sep}`)
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'error desconocido'
}
