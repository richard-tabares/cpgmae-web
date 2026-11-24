import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { DatasetForm } from './dataset-form'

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
      <DatasetForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('DatasetForm', () => {
  it('exige al menos un formato', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear dataset' }))

    expect(screen.getByText('Agrega al menos un formato.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el dataset con formatos separados por comas', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'dataset-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Contratación')
    await user.type(screen.getByLabelText('Licencia (obligatorio)'), 'CC-BY-4.0')
    await user.type(screen.getByLabelText('Formatos (obligatorio)'), 'CSV, JSON')
    await user.type(
      screen.getByLabelText('Fecha de publicación (obligatorio)'),
      '2026-01-15',
    )
    await user.click(screen.getByRole('button', { name: 'Generar desde el nombre' }))
    await user.click(screen.getByRole('button', { name: 'Crear dataset' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/datasets',
      expect.objectContaining({
        name: 'Contratación',
        license: 'CC-BY-4.0',
        formats: ['CSV', 'JSON'],
        slug: 'contratacion',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/datasets/dataset-1')
  })
})
