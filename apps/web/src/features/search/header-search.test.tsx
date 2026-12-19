import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HeaderSearch } from './header-search'

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  pathname: '/',
  searchPortal: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
  useSearchParams: () => mocks.searchParams,
}))

vi.mock('./search-api', () => ({ searchPortal: mocks.searchPortal }))

describe('HeaderSearch', () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams()
    mocks.pathname = '/'
    mocks.searchPortal.mockReset()
  })

  it('abre el panel sin navegar y expone los atributos ARIA del disparador', async () => {
    const user = userEvent.setup()
    render(<HeaderSearch />)

    const trigger = screen.getByRole('button', { name: 'Buscar en el portal' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('dialog', { name: 'Buscar en el portal' })).toBeVisible()
    expect(mocks.pathname).toBe('/')
    expect(mocks.searchParams.toString()).toBe('')
  })

  it('muestra el término de la URL en el disparador y prellena el panel', async () => {
    mocks.searchParams = new URLSearchParams('q=informe&type=news')
    const user = userEvent.setup()
    render(<HeaderSearch />)

    const trigger = screen.getByRole('button', { name: 'Buscar en el portal: informe' })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    expect(within(dialog).getByLabelText('Texto')).toHaveValue('informe')
    expect(within(dialog).getByLabelText('Tipo')).toHaveValue('news')
    expect(mocks.searchPortal).not.toHaveBeenCalled()
  })

  it('reinicia la sesión al cambiar de ruta y toma los parámetros de la nueva URL', async () => {
    mocks.searchPortal.mockResolvedValue({
      data: {
        items: [
          {
            id: '123e4567-e89b-42d3-a456-426614174000',
            contentId: '223e4567-e89b-42d3-a456-426614174000',
            type: 'news',
            title: 'Informe de gestión',
            summary: null,
            url: '/noticias/informe',
            publishedAt: '2026-01-01T00:00:00.000Z',
            category: null,
            section: { code: 'noticias', name: 'Noticias' },
            highlight: '<mark>Informe</mark>',
          },
        ],
        facets: {
          type: [{ value: 'news', count: 1 }],
          section: [{ code: 'noticias', name: 'Noticias', count: 1 }],
          category: [],
          year: [],
        },
      },
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    })
    const user = userEvent.setup()
    const { rerender } = render(<HeaderSearch />)

    await user.click(screen.getByRole('button', { name: 'Buscar en el portal' }))
    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))

    mocks.pathname = '/noticias'
    mocks.searchParams = new URLSearchParams('q=noticia')
    rerender(<HeaderSearch />)

    await user.click(screen.getByRole('button', { name: 'Buscar en el portal: noticia' }))
    const reopened = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    expect(within(reopened).getByLabelText('Texto')).toHaveValue('noticia')
    expect(within(reopened).queryByText('1 resultados encontrados.')).not.toBeInTheDocument()
    expect(mocks.searchPortal).toHaveBeenCalledTimes(1)
  })
})
