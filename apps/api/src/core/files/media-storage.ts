import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { AppError } from '../../http/errors/app-error.js'

export type StoredMedia = {
  storageKey: string
  absolutePath: string
  thumbnailKey: string | null
  absoluteThumbnailPath: string | null
}

export type ThumbnailBuffers = Partial<Record<320 | 768 | 1280, Buffer>>

export async function storeMediaFile({
  uploadDir,
  buffer,
  kind,
  extension,
  thumbnails,
  folder,
}: {
  uploadDir: string
  buffer: Buffer
  kind: 'image' | 'document'
  extension: string
  thumbnails?: ThumbnailBuffers
  folder?: string
}): Promise<StoredMedia> {
  const now = new Date()
  const year = String(now.getUTCFullYear())
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const id = randomUUID()
  const targetFolder = folder ?? (kind === 'image' ? 'media' : 'documents')
  const storageKey = `${targetFolder}/${year}/${month}/${id}.${extension}`
  const absolutePath = resolveInside(uploadDir, storageKey)

  await mkdir(dirname(absolutePath), { recursive: true, mode: 0o750 })
  await writeFile(absolutePath, buffer, { mode: 0o640 })

  let thumbnailKey: string | null = null
  let absoluteThumbnailPath: string | null = null

  if (thumbnails !== undefined) {
    const defaultThumbnail = thumbnails[768]
    if (defaultThumbnail !== undefined) {
      thumbnailKey = `${targetFolder}/${year}/${month}/${id}-768.webp`
      absoluteThumbnailPath = resolveInside(uploadDir, thumbnailKey)
      await writeFile(absoluteThumbnailPath, defaultThumbnail, { mode: 0o640 })
    }

    for (const size of [320, 1280] as const) {
      const thumbnail = thumbnails[size]
      if (thumbnail === undefined) continue
      const path = `${targetFolder}/${year}/${month}/${id}-${size}.webp`
      await writeFile(resolveInside(uploadDir, path), thumbnail, { mode: 0o640 })
    }
  }

  return { storageKey, absolutePath, thumbnailKey, absoluteThumbnailPath }
}

export function resolveMediaFile(uploadDir: string, storageKey: string): string {
  return resolveInside(uploadDir, storageKey)
}

export function thumbnailStorageKey(storageKey: string, size: 320 | 768 | 1280): string {
  const parsed = basename(storageKey)
  const extension = parsed.includes('.') ? parsed.slice(parsed.lastIndexOf('.')) : ''
  const name = extension.length === 0 ? parsed : parsed.slice(0, -extension.length)
  return `${dirname(storageKey)}/${name}-${size}.webp`
}

function resolveInside(uploadDir: string, storageKey: string): string {
  const absolute = resolve(uploadDir, storageKey)
  const relativePath = relative(uploadDir, absolute)

  if (
    relativePath.startsWith('..') ||
    relativePath.includes(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    throw new AppError('VALIDATION_ERROR', 'La ruta del archivo no es válida.')
  }

  return absolute
}
