import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { MenuForm } from './menu-form'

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
      <MenuForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('MenuForm', () => {
  it('valida nombre y slug', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear menú' }))

    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el menú y navega al detalle', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'menu-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Menú principal')
    await user.click(screen.getByRole('button', { name: 'Generar desde el nombre' }))
    await user.selectOptions(screen.getByLabelText('Ubicación (obligatorio)'), 'footer')
    await user.click(screen.getByRole('button', { name: 'Crear menú' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/menus',
      expect.objectContaining({
        name: 'Menú principal',
        slug: 'menu-principal',
        location: 'footer',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/configuracion/menus/menu-1')
  })
})
