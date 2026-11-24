import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PqrsdStatusForm } from './pqrsd-status-form'
import { pqrsdDetail, publicMessage } from './pqrsd-test-fixtures'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

afterEach(() => {
  vi.clearAllMocks()
})

describe('PqrsdStatusForm', () => {
  it('explica y bloquea cerrar o responder sin respuesta pública', () => {
    render(
      <ToastProvider>
        <PqrsdStatusForm detail={pqrsdDetail()} canWrite />
      </ToastProvider>,
    )

    expect(screen.getByText(/primero debes registrar una respuesta pública/)).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'Respondida (requiere respuesta pública)' }),
    ).toBeDisabled()
  })

  it('envía un cambio de estado permitido y conserva el motivo', async () => {
    const user = userEvent.setup()
    const detail = pqrsdDetail({
      status: 'respondida',
      effectiveStatus: 'respondida',
      messages: [publicMessage()],
    })
    const post = vi.fn(() => Promise.resolve({ data: detail }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    render(
      <ToastProvider>
        <PqrsdStatusForm detail={detail} canWrite />
      </ToastProvider>,
    )

    await user.selectOptions(screen.getByLabelText('Nuevo estado (obligatorio)'), 'cerrada')
    await user.type(screen.getByLabelText('Motivo'), 'Respuesta entregada.')
    await user.click(screen.getByRole('button', { name: 'Cambiar estado' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pqrsd/123e4567-e89b-42d3-a456-426614174000/status',
      { status: 'cerrada', reason: 'Respuesta entregada.' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })
})
