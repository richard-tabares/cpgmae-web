import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { ProjectForm } from './project-form'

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
      <ProjectForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('ProjectForm', () => {
  it('valida el presupuesto monetario', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Proyecto')
    await user.type(screen.getByLabelText('Presupuesto'), '1.999')
    await user.click(screen.getByRole('button', { name: 'Crear proyecto' }))

    expect(
      screen.getByText('Usa un valor numérico no negativo con hasta dos decimales.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea el proyecto con archivo', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: MEDIA_ID }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'project-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ postForm, post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Parque central')
    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2026')
    await user.type(screen.getByLabelText('Presupuesto'), '1250000.00')
    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    await user.upload(
      screen.getByLabelText('Archivo del proyecto (obligatorio)'),
      new File(['contenido'], 'proyecto.pdf', { type: 'application/pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Crear proyecto' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/projects',
      expect.objectContaining({
        name: 'Parque central',
        status: 'formulacion',
        year: 2026,
        budget: '1250000.00',
        slug: 'parque-central',
        mediaId: MEDIA_ID,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/proyectos/project-1')
  })
})
