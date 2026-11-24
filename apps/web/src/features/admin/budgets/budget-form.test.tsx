import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { BudgetForm } from './budget-form'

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
      <BudgetForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('BudgetForm', () => {
  it('crea el presupuesto anual', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'budget-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2026')
    await user.type(screen.getByLabelText('Notas'), 'Presupuesto inicial')
    await user.click(screen.getByRole('button', { name: 'Crear presupuesto' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/budgets',
      { year: 2026, notes: 'Presupuesto inicial' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/presupuestos/budget-1')
  })
})
