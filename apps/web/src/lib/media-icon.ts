import { File, FileImage, FileSpreadsheet, FileText, FileType, type LucideIcon } from 'lucide-react'
import type { Media } from '@cpgmae/contracts/media'

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'])
const WORD_EXTENSIONS = new Set(['doc', 'docx'])
const EXCEL_EXTENSIONS = new Set(['xls', 'xlsx'])

function normalizeExtension(extension: string): string {
  return extension.toLowerCase().replace(/^\./, '')
}

export function resolveMediaIcon(
  media: Pick<Media, 'kind' | 'mimeType' | 'extension'>,
): LucideIcon {
  const mimeType = media.mimeType.toLowerCase()
  const extension = normalizeExtension(media.extension)

  if (media.kind === 'image' || mimeType.startsWith('image/') || IMAGE_EXTENSIONS.has(extension)) {
    return FileImage
  }
  if (mimeType === 'application/pdf' || extension === 'pdf') {
    return FileText
  }
  if (
    mimeType.includes('wordprocessingml') ||
    mimeType === 'application/msword' ||
    WORD_EXTENSIONS.has(extension)
  ) {
    return FileType
  }
  if (
    mimeType.includes('spreadsheetml') ||
    mimeType === 'application/vnd.ms-excel' ||
    EXCEL_EXTENSIONS.has(extension)
  ) {
    return FileSpreadsheet
  }
  return File
}
