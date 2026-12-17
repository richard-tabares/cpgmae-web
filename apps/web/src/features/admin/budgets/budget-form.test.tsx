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

const MEDIA_ID = '223e4567-e89b-42d3-a456-426614174000'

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
  it('exige un documento', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2026')
    await user.click(screen.getByRole('button', { name: 'Crear presupuesto' }))

    expect(screen.getByText('Adjunta el documento del presupuesto.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el presupuesto con archivo', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: MEDIA_ID }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'budget-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ postForm, post }, {}),
    )

    renderForm()

    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2026')
    await user.type(screen.getByLabelText('Notas'), 'Presupuesto inicial')
    await user.upload(
      screen.getByLabelText('Archivo del presupuesto (obligatorio)'),
      new File(['contenido'], 'presupuesto.pdf', { type: 'application/pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Crear presupuesto' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/budgets',
      { year: 2026, notes: 'Presupuesto inicial', mediaId: MEDIA_ID },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/presupuestos/budget-1')
  })
})
