import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Page } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PageForm } from './page-form'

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
      <PageForm />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PageForm', () => {
  it('valida los campos obligatorios', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Crear página' }))

    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('genera el slug desde el título', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Mi página de prueba')
    expect(screen.getByLabelText('Slug (obligatorio)')).toHaveValue('mi-pagina-de-prueba')

    await user.clear(screen.getByLabelText('Slug (obligatorio)'))
    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))

    expect(screen.getByLabelText('Slug (obligatorio)')).toHaveValue('mi-pagina-de-prueba')
  })

  it('muestra las secciones alineadas con las rutas públicas', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'p1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post, patch: vi.fn() }, {}),
    )

    renderForm()
    const select = screen.getByLabelText(/Sección/)
    within(select).getByRole('option', { name: 'Atención y Servicios' })
    within(select).getByRole('option', { name: 'Planes y Proyectos' })
    expect(within(select).queryByRole('option', { name: 'Atención y servicios' })).toBeNull()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Horarios de atención')
    await user.selectOptions(select, 'atencion-y-servicios')
    await user.type(screen.getByLabelText('Cuerpo (obligatorio)'), '<p>Contenido</p>')
    await user.click(screen.getByRole('button', { name: 'Crear página' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pages',
      expect.objectContaining({ section: 'atencion-y-servicios' }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('crea la página y navega al listado', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'p1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post, patch: vi.fn() }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Página de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    await user.type(screen.getByLabelText('Cuerpo (obligatorio)'), '<p>Contenido</p>')
    await user.click(screen.getByRole('button', { name: 'Crear página' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pages',
      expect.objectContaining({
        title: 'Página de prueba',
        slug: 'pagina-de-prueba',
        section: 'institucional',
        bodyHtml: '<p>Contenido</p>',
        documents: [],
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/paginas')
  })

  it('envía los documentos adjuntos existentes al actualizar', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => Promise.resolve({ data: { id: 'p1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post: vi.fn(), patch }, {}),
    )
    const page: Page = {
      id: 'p1',
      title: 'Página existente',
      slug: 'pagina-existente',
      section: 'institucional',
      excerpt: null,
      bodyHtml: '<p>Contenido</p>',
      bodyText: 'Contenido',
      metaTitle: null,
      metaDescription: null,
      publishedAt: '2026-01-01T00:00:00.000Z',
      status: 'published',
      url: '/institucional/pagina-existente',
      documents: [
        {
          mediaId: '11111111-1111-4111-8111-111111111111',
          title: 'Informe anual',
          originalName: 'informe.pdf',
          mimeType: 'application/pdf',
          extension: 'pdf',
          sizeBytes: 2048,
        },
      ],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null,
    }

    render(
      <ToastProvider>
        <PageForm page={page} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(patch).toHaveBeenCalledWith(
      '/admin/pages/p1',
      expect.objectContaining({
        documents: [{ mediaId: '11111111-1111-4111-8111-111111111111', title: 'Informe anual' }],
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
