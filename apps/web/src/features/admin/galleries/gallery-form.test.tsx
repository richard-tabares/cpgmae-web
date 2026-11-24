import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { GalleryForm } from './gallery-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

function renderForm() {
  return render(
    <ToastProvider>
      <GalleryForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('GalleryForm', () => {
  it('valida título y slug', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear galería' }))

    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea la galería y navega al detalle', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'gallery-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Galería de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('Descripción'), 'Fotos del evento')
    await user.click(screen.getByRole('button', { name: 'Crear galería' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/galleries',
      expect.objectContaining({
        title: 'Galería de prueba',
        slug: 'galeria-de-prueba',
        description: 'Fotos del evento',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/galerias/gallery-1')
  })
})
