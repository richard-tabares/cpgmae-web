import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { NewsCategory, NewsTag } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { NewsForm } from './news-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

const category: NewsCategory = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Noticias',
  slug: 'noticias',
  description: null,
  newsCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const tag: NewsTag = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Anuncio',
  slug: 'anuncio',
  newsCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderForm() {
  return render(
    <ToastProvider>
      <NewsForm categories={[category]} tags={[tag]} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('NewsForm', () => {
  it('exige al menos una categoría', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Noticia de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('Cuerpo (obligatorio)'), '<p>Contenido</p>')
    await user.click(screen.getByRole('button', { name: 'Crear noticia' }))

    expect(screen.getByText('Selecciona al menos una categoría.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('crea la noticia con categoría y etiqueta', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'n1' }, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post, patch: vi.fn() }, {}),
    )

    renderForm()

    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Noticia de prueba')
    await user.click(screen.getByRole('button', { name: 'Generar desde el título' }))
    await user.type(screen.getByLabelText('Cuerpo (obligatorio)'), '<p>Contenido</p>')
    const categoryCheckbox = screen.getByLabelText('Noticias')
    const tagCheckbox = screen.getByLabelText('Anuncio')
    await user.click(categoryCheckbox)
    await user.click(tagCheckbox)
    expect(categoryCheckbox).toBeChecked()
    expect(tagCheckbox).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Crear noticia' }))

    expect(screen.queryByText('Selecciona al menos una categoría.')).not.toBeInTheDocument()
    expect(screen.queryAllByRole('alert').map((element) => element.textContent)).toEqual([])
    expect(post).toHaveBeenCalledWith(
      '/admin/news',
      expect.objectContaining({
        title: 'Noticia de prueba',
        slug: 'noticia-de-prueba',
        bodyHtml: '<p>Contenido</p>',
        categoryIds: [category.id],
        tagIds: [tag.id],
        documents: [],
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.push).toHaveBeenCalledWith('/gestion/contenido/noticias')
  })
})
