import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PageForm } from './page-form'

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
      <PageForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PageForm', () => {
  it('valida los campos obligatorios', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear página' }))

    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('genera el slug desde el título', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Mi página de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))

    expect(screen.getByLabelText('Slug (obligatorio)')).toHaveValue('mi-pagina-de-prueba')
  })

  it('crea la página y navega al listado', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'p1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post, patch: vi.fn() }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Página de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('Cuerpo (obligatorio)'), '<p>Contenido</p>')
    await user.click(screen.getByRole('button', { name: 'Crear página' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pages',
      expect.objectContaining({
        title: 'Página de prueba',
        slug: 'pagina-de-prueba',
        section: 'institucional',
        bodyHtml: '<p>Contenido</p>',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/paginas')
  })
})
