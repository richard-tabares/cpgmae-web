import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { RedirectForm } from './redirect-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function renderForm() {
  return render(
    <ToastProvider>
      <RedirectForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('RedirectForm', () => {
  it('valida origen y destino', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear redirección' }))

    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea una redirección', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'r1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Ruta de origen (obligatorio)'), '/viejo')
    await user.type(screen.getByLabelText('Destino (obligatorio)'), '/nuevo')
    await user.selectOptions(screen.getByLabelText('Código de estado'), '302')
    await user.click(screen.getByRole('button', { name: 'Crear redirección' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/redirects',
      expect.objectContaining({
        fromPath: '/viejo',
        toPath: '/nuevo',
        statusCode: 302,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })
})
