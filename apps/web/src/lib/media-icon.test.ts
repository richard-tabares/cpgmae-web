import { File, FileImage, FileSpreadsheet, FileText, FileType } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { resolveMediaIcon } from './media-icon'

describe('resolveMediaIcon', () => {
  it('asigna icono de imagen a los medios de tipo imagen', () => {
    expect(resolveMediaIcon({ kind: 'image', mimeType: 'image/png', extension: 'png' })).toBe(
      FileImage,
    )
  })

  it('asigna icono de documento a los PDF', () => {
    expect(
      resolveMediaIcon({ kind: 'document', mimeType: 'application/pdf', extension: 'pdf' }),
    ).toBe(FileText)
  })

  it('asigna icono de texto a los documentos Word', () => {
    expect(
      resolveMediaIcon({
        kind: 'document',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        extension: 'docx',
      }),
    ).toBe(FileType)
  })

  it('asigna icono de hoja de cálculo a los archivos Excel', () => {
    expect(
      resolveMediaIcon({
        kind: 'document',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        extension: 'xlsx',
      }),
    ).toBe(FileSpreadsheet)
  })

  it('asigna icono genérico a tipos desconocidos', () => {
    expect(
      resolveMediaIcon({ kind: 'document', mimeType: 'application/zip', extension: 'zip' }),
    ).toBe(File)
  })
})
