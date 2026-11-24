import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { MediaUploadForm } from './media-upload-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function renderForm() {
  return render(
    <ToastProvider>
      <MediaUploadForm />
    </ToastProvider>,
  )
}

function imageFile() {
  return new File(['contenido'], 'foto.png', { type: 'image/png' })
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('MediaUploadForm', () => {
  it('exige el archivo y el texto alternativo en imágenes', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Subir archivo' }))
    expect(screen.getByText('Selecciona un archivo.')).toBeInTheDocument()

    await user.upload(screen.getByLabelText('Archivo (obligatorio)'), imageFile())
    await user.click(screen.getByRole('button', { name: 'Subir archivo' }))
    expect(
      screen.getByText('El texto alternativo es obligatorio para imágenes.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('sube el archivo y lo publica si corresponde', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: 'media-1' }, meta: { warnings: [] } }),
    )
    const patch = vi.fn(() => Promise.resolve({ data: { id: 'media-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ postForm, patch }, {}),
    )

    renderForm()

    await user.upload(screen.getByLabelText('Archivo (obligatorio)'), imageFile())
    await user.type(screen.getByLabelText('Texto alternativo'), 'Foto de prueba')
    await user.selectOptions(screen.getByLabelText('Visibilidad inicial'), 'public')
    await user.click(screen.getByRole('button', { name: 'Subir archivo' }))

    expect(postForm).toHaveBeenCalledWith(
      '/admin/media',
      expect.any(FormData),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(patch).toHaveBeenCalledWith(
      '/admin/media/media-1',
      { visibility: 'public' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })
})
