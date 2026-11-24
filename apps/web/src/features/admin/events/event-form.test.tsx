import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { EventForm } from './event-form'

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
      <EventForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('EventForm', () => {
  it('exige una fecha de inicio válida', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear evento' }))

    expect(
      screen.getByText('La fecha de inicio es obligatoria y debe ser válida.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('rechaza una fecha de fin anterior al inicio', async () => {
    const user = userEvent.setup()
    renderForm()

    fireEvent.change(screen.getByLabelText('Fecha de inicio (obligatorio)'), {
      target: { value: '2026-12-10T10:00' },
    })
    fireEvent.change(screen.getByLabelText('Fecha de fin'), {
      target: { value: '2026-12-09T10:00' },
    })
    await user.click(screen.getByRole('button', { name: 'Crear evento' }))

    expect(
      screen.getByText('La fecha de fin no puede ser anterior al inicio.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el evento', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'event-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Foro ciudadano')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    fireEvent.change(screen.getByLabelText('Fecha de inicio (obligatorio)'), {
      target: { value: '2026-12-10T10:00' },
    })
    await user.type(screen.getByLabelText('Lugar'), 'Auditorio')
    await user.click(screen.getByRole('button', { name: 'Crear evento' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/events',
      expect.objectContaining({
        title: 'Foro ciudadano',
        slug: 'foro-ciudadano',
        location: 'Auditorio',
        startAt: new Date('2026-12-10T10:00').toISOString(),
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/eventos')
  })
})
