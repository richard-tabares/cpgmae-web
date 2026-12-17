import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { DocumentVersionForm } from './document-version-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function renderForm() {
  return render(
    <ToastProvider>
      <DocumentVersionForm documentId="doc-1" />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('DocumentVersionForm', () => {
  it('muestra accesibilidad marcada por defecto y exige archivo y accesibilidad', async () => {
    const user = userEvent.setup()
    renderForm()

    const accessibilityCheckbox = screen.getByLabelText(
      'Revisé la accesibilidad de la nueva versión',
    )
    expect(accessibilityCheckbox).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Agregar versión' }))
    expect(screen.getByText('Selecciona el archivo de la nueva versión.')).toBeInTheDocument()

    await user.upload(
      screen.getByLabelText('Nuevo archivo (obligatorio)'),
      new File(['%PDF-1.4'], 'v2.pdf', { type: 'application/pdf' }),
    )
    await user.click(accessibilityCheckbox)
    await user.click(screen.getByRole('button', { name: 'Agregar versión' }))
    expect(
      screen.getByText('Debes confirmar la revisión de accesibilidad.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('sube el archivo y registra la versión', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: 'media-2' }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'v2' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ postForm, post }, {}),
    )

    renderForm()

    await user.upload(
      screen.getByLabelText('Nuevo archivo (obligatorio)'),
      new File(['%PDF-1.4'], 'v2.pdf', { type: 'application/pdf' }),
    )
    await user.type(screen.getByLabelText('Notas de la versión'), 'Corrección')
    await user.click(screen.getByRole('button', { name: 'Agregar versión' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/documents/doc-1/versions',
      expect.objectContaining({
        mediaId: 'media-2',
        accessibilityChecked: true,
        notes: 'Corrección',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
    expect(
      screen.getByLabelText('Revisé la accesibilidad de la nueva versión'),
    ).toBeChecked()
  })
})
