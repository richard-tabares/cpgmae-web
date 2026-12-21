import { render, screen } from '@testing-library/react'
import type { Media } from '@cpgmae/contracts/media'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { MediaRowActions } from './media-row-actions'

vi.mock('@/features/admin/client', () => ({
  adminMutate: vi.fn(),
  adminMutateVoid: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

const MEDIA: Media = {
  id: '223e4567-e89b-42d3-a456-426614174000',
  storageKey: 'documents/informe.pdf',
  originalName: 'informe.pdf',
  mimeType: 'application/pdf',
  extension: 'pdf',
  sizeBytes: 1024,
  checksumSha256: 'a'.repeat(64),
  kind: 'document',
  visibility: 'private',
  width: null,
  height: null,
  thumbnailKey: null,
  altText: null,
  caption: null,
  credit: null,
  title: 'Informe',
  description: 'Informe de prueba',
  documentType: 'informe',
  publicationDate: '2026-01-01',
  source: null,
  author: null,
  accessibilityChecked: true,
  accessibilityNotes: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
}

function renderActions(media: Media = MEDIA, canWrite = true) {
  return render(
    <ToastProvider>
      <MediaRowActions media={media} canWrite={canWrite} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('MediaRowActions', () => {
  it('muestra la acción Descargar con el enlace al endpoint admin', () => {
    renderActions()

    const download = screen.getByRole('link', { name: 'Descargar' })
    expect(download).toHaveAttribute('href', `/api/v1/admin/media/${MEDIA.id}/download`)
  })

  it('muestra Descargar aunque no haya permiso de escritura y oculta acciones de escritura', () => {
    renderActions(MEDIA, false)

    expect(screen.getByRole('link', { name: 'Descargar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })

  it('permite descargar medios eliminados lógicamente', () => {
    renderActions({ ...MEDIA, deletedAt: '2026-01-02T00:00:00.000Z' }, false)

    expect(screen.getByRole('link', { name: 'Descargar' })).toBeInTheDocument()
  })
})
