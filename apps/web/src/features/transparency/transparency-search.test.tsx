import type { SearchResponse } from '@cpgmae/contracts/search'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TransparencySearch } from './transparency-search'

const mocks = vi.hoisted(() => ({
  pathname: '/transparencia',
  searchPortal: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
}))

vi.mock('@/features/search/search-api', () => ({ searchPortal: mocks.searchPortal }))

function makeResponse(): SearchResponse {
  return {
    data: {
      items: [
        {
          id: '123e4567-e89b-42d3-a456-426614174000',
          contentId: '223e4567-e89b-42d3-a456-426614174000',
          type: 'news',
          title: 'Informe de gestión',
          summary: 'Resumen del informe',
          url: '/noticias/informe',
          publishedAt: '2026-01-01T00:00:00.000Z',
          category: null,
          section: { code: 'noticias', name: 'Noticias' },
          highlight: '<mark>Informe</mark> de gestión',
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
  }
}

describe('TransparencySearch', () => {
  beforeEach(() => {
    mocks.pathname = '/transparencia'
    mocks.searchPortal.mockReset()
  })

  it('abre el modal general con todos los filtros vacíos y sin búsqueda automática', async () => {
    const user = userEvent.setup()
    render(<TransparencySearch />)

    const trigger = screen.getByRole('button', { name: 'Buscar en el portal' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    expect(dialog).toBeVisible()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(within(dialog).getByLabelText('Texto')).toHaveValue('')
    expect(within(dialog).getByLabelText('Tipo')).toHaveValue('')
    expect(within(dialog).getByLabelText('Sección')).toHaveValue('')
    expect(within(dialog).getByLabelText('Año')).toHaveValue(null)
    expect(within(dialog).getByLabelText('Desde')).toHaveValue('')
    expect(within(dialog).getByLabelText('Hasta')).toHaveValue('')
    expect(
      within(within(dialog).getByLabelText('Tipo'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Todos'])
    expect(
      within(within(dialog).getByLabelText('Sección'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Todas'])
    expect(mocks.searchPortal).not.toHaveBeenCalled()
  })

  it('consulta la búsqueda general sin filtro de sección y muestra los resultados', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse())
    const user = userEvent.setup()
    render(<TransparencySearch variant="action" />)

    await user.click(screen.getByRole('button', { name: 'Buscar en el portal' }))
    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))

    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })
    expect(mocks.searchPortal).toHaveBeenCalledWith(
      { q: 'informe', page: 1, pageSize: 10 },
      expect.any(AbortSignal),
    )
    expect(within(dialog).getByRole('link', { name: 'Informe de gestión' })).toHaveAttribute(
      'href',
      '/noticias/informe',
    )
  })

  it('cierra el modal devolviendo el foco al disparador de Transparencia', async () => {
    const user = userEvent.setup()
    render(<TransparencySearch variant="action" />)

    const trigger = screen.getByRole('button', { name: 'Buscar en el portal' })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))

    expect((dialog as HTMLDialogElement).open).toBe(false)
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('reinicia la sesión al cambiar de ruta y abre los filtros vacíos', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse())
    const user = userEvent.setup()
    const { rerender } = render(<TransparencySearch />)

    await user.click(screen.getByRole('button', { name: 'Buscar en el portal' }))
    const dialog = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))

    mocks.pathname = '/transparencia/normatividad'
    rerender(<TransparencySearch />)

    await user.click(screen.getByRole('button', { name: 'Buscar en el portal' }))
    const reopened = screen.getByRole('dialog', { name: 'Buscar en el portal' })
    expect(within(reopened).getByLabelText('Texto')).toHaveValue('')
    expect(within(reopened).getByLabelText('Sección')).toHaveValue('')
    expect(within(reopened).queryByText('1 resultados encontrados.')).not.toBeInTheDocument()
    expect(mocks.searchPortal).toHaveBeenCalledTimes(1)
  })
})
