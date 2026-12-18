import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PqrsdMessageForms } from './pqrsd-message-forms'
import { pqrsdDetail, publicMessage } from './pqrsd-test-fixtures'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function renderForms(status: 'radicada' | 'asignada' | 'cerrada' = 'asignada') {
  return render(
    <ToastProvider>
      <PqrsdMessageForms
        detail={pqrsdDetail({ status, effectiveStatus: status })}
        canWrite
      />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PqrsdMessageForms', () => {
  it('conserva la respuesta pública cuando el envío falla', async () => {
    const user = userEvent.setup()
    mocks.adminMutate.mockRejectedValue(new Error('Fallo de red'))

    renderForms()

    await user.type(
      screen.getByLabelText('Mensaje público (obligatorio)'),
      'Respuesta que debe conservarse.',
    )
    await user.click(screen.getByRole('button', { name: 'Responder públicamente' }))

    expect(await screen.findByText('Ocurrió un error inesperado. Inténtalo de nuevo.')).toBeInTheDocument()
    expect(screen.getByLabelText('Mensaje público (obligatorio)')).toHaveValue(
      'Respuesta que debe conservarse.',
    )
  })

  it('guarda notas internas sin mezclarlas con la respuesta pública', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: pqrsdDetail() }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForms()

    await user.type(screen.getByLabelText('Nota interna (obligatorio)'), 'Nota reservada.')
    await user.click(screen.getByRole('button', { name: 'Guardar nota interna' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pqrsd/123e4567-e89b-42d3-a456-426614174000/messages',
      { visibility: 'internal', body: 'Nota reservada.' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('explica que primero debe asignarse o pasar a trámite para responder', () => {
    renderForms('radicada')

    expect(screen.getByText(/Asigna un responsable o cambia la PQRSD/)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Responder públicamente' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar nota interna' })).toBeInTheDocument()
  })

  it('oculta la respuesta pública cuando ya existe y conserva la nota interna', () => {
    render(
      <ToastProvider>
        <PqrsdMessageForms
          detail={pqrsdDetail({
            status: 'respondida',
            effectiveStatus: 'respondida',
            respondedAt: '2026-11-20T15:00:00.000Z',
            messages: [publicMessage()],
          })}
          canWrite
        />
      </ToastProvider>,
    )

    expect(
      screen.getByText(/Esta PQRSD ya tiene una respuesta pública registrada/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Responder públicamente' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Mensaje público (obligatorio)')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar nota interna' })).toBeInTheDocument()
  })

  it('bloquea respuestas y notas cuando la PQRSD está cerrada', () => {
    renderForms('cerrada')

    expect(screen.getByText(/No se pueden registrar nuevas respuestas/)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Responder públicamente' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar nota interna' })).not.toBeInTheDocument()
  })
})
