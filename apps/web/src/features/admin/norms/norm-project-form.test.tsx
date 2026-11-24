import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Norm } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { NormProjectForm } from './norm-project-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const norm: Norm = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  type: 'ley',
  number: '123',
  year: 2026,
  issuingEntity: 'Congreso',
  epigraph: 'Ley de prueba',
  summary: null,
  validityStatus: 'vigente',
  publicationDate: '2026-01-01',
  officialUrl: null,
  mediaId: null,
  slug: 'ley-de-prueba',
  url: '/normatividad/ley-de-prueba',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
}

function renderForm() {
  return render(
    <ToastProvider>
      <NormProjectForm norms={[norm]} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('NormProjectForm', () => {
  it('crea un proyecto normativo', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'project-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título del proyecto (obligatorio)'), 'Consulta pública')
    await user.type(
      screen.getByLabelText('Descripción del proyecto (obligatorio)'),
      'Texto del proyecto',
    )
    await user.click(screen.getByRole('button', { name: 'Crear proyecto normativo' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/norms/comments',
      expect.objectContaining({
        commentType: 'proyecto_normativo',
        normId: norm.id,
        title: 'Consulta pública',
        body: 'Texto del proyecto',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('rechaza un periodo invertido', async () => {
    const user = userEvent.setup()
    renderForm()

    fireEvent.change(screen.getByLabelText('Inicio del periodo de comentarios (obligatorio)'), {
      target: { value: '2026-12-31' },
    })
    fireEvent.change(screen.getByLabelText('Fin del periodo de comentarios (obligatorio)'), {
      target: { value: '2026-12-01' },
    })
    await user.click(screen.getByRole('button', { name: 'Crear proyecto normativo' }))

    expect(
      screen.getByText('El fin del periodo debe ser posterior al inicio.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })
})
