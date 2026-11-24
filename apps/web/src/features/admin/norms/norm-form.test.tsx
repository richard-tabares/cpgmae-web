import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { NormForm } from './norm-form'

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
      <NormForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('NormForm', () => {
  it('exige enlace o archivo', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear norma' }))

    expect(
      screen.getByText('Agrega un enlace oficial o un archivo descargable.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea la norma con enlace oficial', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'norm-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Número (obligatorio)'), '123')
    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2026')
    await user.type(screen.getByLabelText('Entidad emisora (obligatorio)'), 'Congreso')
    await user.type(screen.getByLabelText('Título / epígrafe (obligatorio)'), 'Ley de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('URL oficial'), 'https://example.test/norma')
    await user.click(screen.getByRole('button', { name: 'Crear norma' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/norms',
      expect.objectContaining({
        type: 'ley',
        number: '123',
        year: 2026,
        issuingEntity: 'Congreso',
        epigraph: 'Ley de prueba',
        slug: 'ley-de-prueba',
        officialUrl: 'https://example.test/norma',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/normatividad/normas/norm-1')
  })
})
