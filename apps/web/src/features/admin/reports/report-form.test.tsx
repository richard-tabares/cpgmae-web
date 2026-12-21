import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { ReportForm } from './report-form'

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
      <ReportForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('ReportForm', () => {
  it('crea el informe con archivo', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: MEDIA_ID }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: { id: 'report-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ postForm, post }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Informe anual')
    await user.type(screen.getByLabelText('Periodo'), '2025')
    await user.clear(screen.getByLabelText('Año (obligatorio)'))
    await user.type(screen.getByLabelText('Año (obligatorio)'), '2025')
    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    await user.upload(
      screen.getByLabelText('Archivo del informe (obligatorio)'),
      new File(['contenido'], 'informe.pdf', { type: 'application/pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Crear informe' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/reports',
      expect.objectContaining({
        type: 'informe_gestion',
        title: 'Informe anual',
        period: '2025',
        year: 2025,
        slug: 'informe-anual',
        mediaId: MEDIA_ID,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/planeacion/informes/report-1')
  })
})
