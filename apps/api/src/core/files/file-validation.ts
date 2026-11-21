import { extname } from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import { AppError } from '../../http/errors/app-error.js'

const IMAGE_EXTENSIONS = new Set(['jpeg', 'jpg', 'png', 'webp'])
const DOCUMENT_EXTENSIONS = new Set(['pdf', 'docx', 'xlsx'])
const ALLOWED_EXTENSIONS = new Set([...IMAGE_EXTENSIONS, ...DOCUMENT_EXTENSIONS])

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024

export type ValidatedFile = {
  kind: 'image' | 'document'
  mimeType: string
  extension: string
  sizeBytes: number
}

export async function validateUploadedFile({
  buffer,
  originalName,
  declaredMimeType,
}: {
  buffer: Buffer
  originalName: string
  declaredMimeType: string
}): Promise<ValidatedFile> {
  const detected = await fileTypeFromBuffer(buffer)
  if (detected === undefined || !ALLOWED_EXTENSIONS.has(detected.ext)) {
    throw new AppError('VALIDATION_ERROR', 'El tipo de archivo no está permitido.')
  }

  if (detected.mime !== declaredMimeType && declaredMimeType !== 'application/octet-stream') {
    throw new AppError('VALIDATION_ERROR', 'El tipo declarado no coincide con el archivo.')
  }

  const originalExtension = extname(originalName).replace('.', '').toLowerCase()
  const normalizedOriginal = originalExtension === 'jpg' ? 'jpeg' : originalExtension
  const detectedExtension = detected.ext === 'jpg' ? 'jpeg' : detected.ext
  if (normalizedOriginal !== detectedExtension) {
    throw new AppError('VALIDATION_ERROR', 'La extensión no coincide con el archivo.')
  }

  const kind = IMAGE_EXTENSIONS.has(detected.ext) ? 'image' : 'document'
  const maxBytes = kind === 'image' ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES

  if (buffer.byteLength > maxBytes) {
    throw new AppError('PAYLOAD_TOO_LARGE', 'El archivo supera el tamaño permitido.')
  }

  return {
    kind,
    mimeType: detected.mime,
    extension: detected.ext === 'jpeg' ? 'jpg' : detected.ext,
    sizeBytes: buffer.byteLength,
  }
}

export function isDocumentExtension(extension: string): boolean {
  return DOCUMENT_EXTENSIONS.has(extension)
}
