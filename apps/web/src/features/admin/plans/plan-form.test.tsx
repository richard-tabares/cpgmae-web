import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PlanForm } from './plan-form'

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
      <PlanForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PlanForm', () => {
  it('exige un documento', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Plan')
    await user.type(screen.getByLabelText('Periodo (obligatorio)'), '2026')
    await user.type(screen.getByLabelText('Slug (obligatorio)'), 'plan')
    await user.click(screen.getByRole('button', { name: 'Crear plan' }))

    expect(screen.getByText('Adjunta el documento del plan.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el plan con archivo', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: MEDIA_ID }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'plan-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ postForm, post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Plan de acción')
    await user.type(screen.getByLabelText('Periodo (obligatorio)'), '2024-2027')
    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2024')
    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    await user.upload(
      screen.getByLabelText('Archivo del plan (obligatorio)'),
      new File(['contenido'], 'plan.pdf', { type: 'application/pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Crear plan' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/plans',
      expect.objectContaining({
        type: 'plan_accion',
        name: 'Plan de acción',
        period: '2024-2027',
        year: 2024,
        slug: 'plan-de-accion',
        mediaId: MEDIA_ID,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/planes/plan-1')
  })
})
