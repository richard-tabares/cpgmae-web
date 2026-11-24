import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

function renderForm() {
  return render(
    <ToastProvider>
      <DocumentForm sections={sections} />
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
  it('valida accesibilidad, secciones y archivo', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(
      screen.getByText('Debes confirmar la revisión de accesibilidad.'),
    ).toBeInTheDocument()

    await user.click(screen.getByLabelText('Revisé la accesibilidad del documento'))
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(screen.getByText('Selecciona al menos una sección.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('1 · Acceso a la información'))
    await user.click(screen.getByRole('button', { name: 'Crear documento' }))
    expect(screen.getByText('Selecciona el archivo del documento.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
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
    await user.click(screen.getByLabelText('Revisé la accesibilidad del documento'))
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
