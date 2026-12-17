import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Document } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { DocumentForm } from './document-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

const sections = [{ code: '1', name: 'Acceso a la información' }]

const existingDocument: Document = {
  id: '00000000-0000-4000-8000-000000000010',
  title: 'Informe existente',
  slug: 'informe-existente',
  description: 'Descripción existente',
  documentType: 'informe',
  publicationDate: '2026-01-01',
  source: null,
  author: null,
  mediaId: '00000000-0000-4000-8000-000000000011',
  checksumSha256: 'a'.repeat(64),
  currentVersion: 1,
  accessibilityChecked: false,
  accessibilityNotes: null,
  transparencySectionCodes: ['1'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
}

function renderForm(document?: Document) {
  return render(
    <ToastProvider>
      <DocumentForm sections={sections} document={document} />
    </ToastProvider>,
  )
}

function pdfFile() {
  return new File(['%PDF-1.4'], 'informe.pdf', { type: 'application/pdf' })
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('DocumentForm', () => {
  it('muestra accesibilidad marcada por defecto y valida accesibilidad, secciones y archivo', async () => {
    const user = userEvent.setup()
    renderForm()

    const accessibilityCheckbox = screen.getByLabelText('Revisé la accesibilidad del documento')
    expect(accessibilityCheckbox).toBeChecked()

    await user.click(accessibilityCheckbox)
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(
      screen.getByText('Debes confirmar la revisión de accesibilidad.'),
    ).toBeInTheDocument()

    await user.click(accessibilityCheckbox)
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(screen.getByText('Selecciona al menos una sección.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('1 · Acceso a la información'))
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(screen.getByText('Selecciona el archivo del documento.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('conserva el valor guardado de accesibilidad al editar un documento', () => {
    renderForm(existingDocument)

    expect(screen.getByLabelText('Revisé la accesibilidad del documento')).not.toBeChecked()
  })

  it('crea el documento subiendo primero el archivo', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: 'media-1' }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'doc-1' }, meta: { warnings: [] } }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ postForm, post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Informe anual')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('Tipo de documento (obligatorio)'), 'informe')
    await user.type(screen.getByLabelText('Descripción (obligatorio)'), 'Descripción del informe')
    await user.upload(screen.getByLabelText('Archivo del documento (obligatorio)'), pdfFile())
    await user.click(screen.getByLabelText('1 · Acceso a la información'))
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))

    expect(postForm).toHaveBeenCalledWith(
      '/admin/media',
      expect.any(FormData),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(post).toHaveBeenCalledWith(
      '/admin/documents',
      expect.objectContaining({
        title: 'Informe anual',
        slug: 'informe-anual',
        mediaId: 'media-1',
        documentType: 'informe',
        transparencySectionCodes: ['1'],
        accessibilityChecked: true,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/documentos')
  })
})
