import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PqrsdExtensionForm } from './pqrsd-extension-form'
import { pqrsdDetail } from './pqrsd-test-fixtures'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

afterEach(() => {
  vi.clearAllMocks()
})

describe('PqrsdExtensionForm', () => {
  it('limita los días según el tipo y registra la prórroga', async () => {
    const user = userEvent.setup()
    const detail = pqrsdDetail()
    const post = vi.fn(() => Promise.resolve({ data: detail }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    render(
      <ToastProvider>
        <PqrsdExtensionForm detail={detail} canWrite />
      </ToastProvider>,
    )

    expect(screen.getByRole('option', { name: '8 días' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '9 días' })).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Días hábiles (obligatorio)'), '2')
    await user.type(
      screen.getByLabelText('Motivo (obligatorio)'),
      'Ampliación justificada del plazo.',
    )
    await user.click(screen.getByRole('button', { name: 'Registrar prórroga' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pqrsd/123e4567-e89b-42d3-a456-426614174000/extension',
      { days: 2, reason: 'Ampliación justificada del plazo.' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('no permite prorrogar dos veces ni una PQRSD vencida', () => {
    const { rerender } = render(
      <ToastProvider>
        <PqrsdExtensionForm detail={pqrsdDetail({ extensionCount: 1 })} canWrite />
      </ToastProvider>,
    )
    expect(screen.getByText(/La PQRSD tiene una única prórroga vigente/)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Registrar prórroga' }),
    ).not.toBeInTheDocument()

    rerender(
      <ToastProvider>
        <PqrsdExtensionForm
          detail={pqrsdDetail({ status: 'vencida', effectiveStatus: 'vencida' })}
          canWrite
        />
      </ToastProvider>,
    )
    expect(screen.getByText(/No se puede prorrogar una PQRSD cuyo plazo ya venció/)).toBeInTheDocument()
  })
})
