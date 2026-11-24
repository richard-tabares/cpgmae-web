import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { ContractForm } from './contract-form'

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
      <ContractForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('ContractForm', () => {
  it('valida el valor monetario', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Valor (obligatorio)'), '1.999')
    await user.click(screen.getByRole('button', { name: 'Crear contrato' }))

    expect(
      screen.getByText('Usa un valor numérico no negativo con hasta dos decimales.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el contrato y navega al detalle', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'contract-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Número (obligatorio)'), 'CT-001')
    await user.type(screen.getByLabelText('Contratista (obligatorio)'), 'Proveedor SA')
    await user.type(screen.getByLabelText('Valor (obligatorio)'), '1250000.00')
    await user.type(screen.getByLabelText('Objeto (obligatorio)'), 'Prestación de servicios')
    await user.click(screen.getByRole('button', { name: 'Generar desde el número' }))
    await user.click(screen.getByRole('button', { name: 'Crear contrato' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/contracts',
      expect.objectContaining({
        contractType: 'contrato',
        number: 'CT-001',
        contractor: 'Proveedor SA',
        value: '1250000.00',
        object: 'Prestación de servicios',
        slug: 'ct-001',
        status: 'celebrado',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/normatividad/contratos/contract-1')
  })
})
