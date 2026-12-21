import { useRef, useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SearchResponse } from '@cpgmae/contracts/search'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_SEARCH_FORM_VALUES, type SearchFormValues } from './search-query'
import { SearchPanel } from './search-panel'
import { useSearchSession } from './use-search-session'

const mocks = vi.hoisted(() => ({ searchPortal: vi.fn() }))

vi.mock('./search-api', () => ({ searchPortal: mocks.searchPortal }))

function resultItem(
  overrides: Partial<SearchResponse['data']['items'][number]> = {},
): SearchResponse['data']['items'][number] {
  return {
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
    ...overrides,
  }
}

function makeResponse({
  items = [resultItem()],
  facets,
  meta,
}: {
  items?: SearchResponse['data']['items']
  facets?: SearchResponse['data']['facets']
  meta?: SearchResponse['meta']
} = {}): SearchResponse {
  return {
    data: {
      items,
      facets: facets ?? {
        type: [{ value: 'news', count: 1 }],
        section: [{ code: 'noticias', name: 'Noticias', count: 1 }],
        category: [],
        year: [],
      },
    },
    meta: meta ?? {
      page: 1,
      pageSize: 10,
      total: items.length,
      totalPages: items.length === 0 ? 0 : 1,
    },
  }
}

function Harness({ urlValues = EMPTY_SEARCH_FORM_VALUES }: { urlValues?: SearchFormValues }) {
  const session = useSearchSession(urlValues)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          session.syncFromUrl()
          setOpen(true)
        }}
      >
        Abrir buscador
      </button>
      <SearchPanel
        open={open}
        onClose={() => setOpen(false)}
        session={session}
        triggerRef={triggerRef}
      />
    </>
  )
}

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Abrir buscador' }))
  return screen.getByRole('dialog', { name: 'Buscar en el portal' })
}

describe('SearchPanel', () => {
  beforeEach(() => {
    mocks.searchPortal.mockReset()
  })

  it('abre el diálogo, enfoca el texto y muestra solo las opciones por defecto', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const dialog = await openPanel(user)

    expect(within(dialog).getByLabelText('Texto')).toHaveFocus()
    expect(within(dialog).getByLabelText('Tipo')).toBeVisible()
    expect(within(dialog).getByLabelText('Sección')).toBeVisible()
    expect(within(dialog).getByLabelText('Año')).toBeVisible()
    expect(within(dialog).getByLabelText('Desde')).toBeVisible()
    expect(within(dialog).getByLabelText('Hasta')).toBeVisible()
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
  })

  it('muestra la validación y no consulta la API con campos vacíos o inválidos', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Ingresa al menos dos caracteres o aplica un filtro.',
    )
    expect(mocks.searchPortal).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText('Texto'), 'a')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'El texto debe tener al menos dos caracteres.',
    )
    expect(mocks.searchPortal).not.toHaveBeenCalled()

    fireEvent.change(within(dialog).getByLabelText('Desde'), { target: { value: '2026-12-31' } })
    fireEvent.change(within(dialog).getByLabelText('Hasta'), { target: { value: '2026-01-01' } })
    await user.clear(within(dialog).getByLabelText('Texto'))
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'La fecha inicial no puede ser posterior a la final.',
    )
    expect(mocks.searchPortal).not.toHaveBeenCalled()
  })

  it('muestra resultados, resaltado y facetas dentro del diálogo', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse())
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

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
    expect(within(dialog).getByText('Informe', { selector: 'mark' })).toBeVisible()
    expect(within(dialog).getByText(/Noticia · Noticias ·/)).toBeVisible()
    expect(within(dialog).queryByText(/news ·/)).not.toBeInTheDocument()
    expect(
      within(within(dialog).getByLabelText('Tipo')).getByRole('option', {
        name: 'Noticia (1)',
      }),
    ).toBeInTheDocument()
    expect(
      within(within(dialog).getByLabelText('Sección')).getByRole('option', {
        name: 'Noticias (1)',
      }),
    ).toBeInTheDocument()
  })

  it('traduce el tipo y la sección del resultado al español', async () => {
    mocks.searchPortal.mockResolvedValue(
      makeResponse({
        items: [
          resultItem({
            type: 'page',
            title: 'Misión y Visión',
            section: { code: 'info-entidad', name: 'info-entidad' },
          }),
        ],
        facets: {
          type: [{ value: 'page', count: 1 }],
          section: [{ code: 'info-entidad', name: 'info-entidad', count: 1 }],
          category: [],
          year: [],
        },
      }),
    )
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'mision')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))

    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })
    expect(within(dialog).getByText(/Página · Información de la entidad ·/)).toBeVisible()
    expect(within(dialog).queryByText(/page ·/)).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/info-entidad/)).not.toBeInTheDocument()
    expect(
      within(within(dialog).getByLabelText('Tipo')).getByRole('option', {
        name: 'Página (1)',
      }),
    ).toBeInTheDocument()
    expect(
      within(within(dialog).getByLabelText('Sección')).getByRole('option', {
        name: 'Información de la entidad (1)',
      }),
    ).toBeInTheDocument()
  })

  it('pagina dentro del panel conservando los filtros', async () => {
    mocks.searchPortal
      .mockResolvedValueOnce(
        makeResponse({
          meta: { page: 1, pageSize: 10, total: 11, totalPages: 2 },
        }),
      )
      .mockResolvedValueOnce(
        makeResponse({
          meta: { page: 2, pageSize: 10, total: 11, totalPages: 2 },
        }),
      )
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('Página 1 de 2')).toBeVisible()
    })

    await user.click(within(dialog).getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => {
      expect(within(dialog).getByText('Página 2 de 2')).toBeVisible()
    })
    expect(mocks.searchPortal).toHaveBeenCalledTimes(2)
    expect(mocks.searchPortal.mock.calls[1]?.[0]).toMatchObject({
      q: 'informe',
      page: 2,
      pageSize: 10,
    })
  })

  it('muestra el estado vacío y permite limpiar la búsqueda', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse({ items: [] }))
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'inexistente')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('No se encontraron resultados')).toBeVisible()
    })

    await user.click(within(dialog).getByRole('button', { name: 'Limpiar búsqueda' }))
    expect(within(dialog).getByLabelText('Texto')).toHaveValue('')
    expect(within(dialog).getByLabelText('Texto')).toHaveFocus()
    expect(
      within(dialog).getByText('Escribe al menos dos caracteres o aplica un filtro para buscar.'),
    ).toBeVisible()
  })

  it('limpia campos, resultados y errores con el botón adicional sin cerrar el panel', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse())
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })

    await user.click(within(dialog).getByRole('button', { name: 'Limpiar búsqueda' }))
    expect(within(dialog).getByLabelText('Texto')).toHaveValue('')
    expect(within(dialog).getByLabelText('Texto')).toHaveFocus()
    expect(within(dialog).queryByText('1 resultados encontrados.')).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Limpiar búsqueda' })).toBeVisible()
    expect((dialog as HTMLDialogElement).open).toBe(true)
  })

  it('muestra la alerta de error y permite reintentar sin cerrar el panel', async () => {
    mocks.searchPortal
      .mockRejectedValueOnce(new Error('fallo'))
      .mockResolvedValueOnce(makeResponse())
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toHaveTextContent(
        'No fue posible completar la búsqueda. Reintenta en unos minutos.',
      )
    })
    expect(within(dialog).getByLabelText('Texto')).toHaveValue('informe')

    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })
  })

  it('cierra con X, Escape y clic en el fondo devolviendo el foco al disparador', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Abrir buscador' })

    let dialog = await openPanel(user)
    expect(document.body.style.overflow).toBe('hidden')
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect((dialog as HTMLDialogElement).open).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(trigger).toHaveFocus()

    dialog = await openPanel(user)
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect((dialog as HTMLDialogElement).open).toBe(false)
    expect(trigger).toHaveFocus()

    dialog = await openPanel(user)
    fireEvent.click(dialog)
    expect((dialog as HTMLDialogElement).open).toBe(false)
    expect(trigger).toHaveFocus()
  })

  it('conserva filtros y resultados al cerrar y reabrir en la misma página', async () => {
    mocks.searchPortal.mockResolvedValue(makeResponse())
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openPanel(user)

    await user.type(within(dialog).getByLabelText('Texto'), 'informe')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await waitFor(() => {
      expect(within(dialog).getByText('1 resultados encontrados.')).toBeVisible()
    })

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    const reopened = await openPanel(user)
    expect(within(reopened).getByLabelText('Texto')).toHaveValue('informe')
    expect(within(reopened).getByText('1 resultados encontrados.')).toBeVisible()
    expect(mocks.searchPortal).toHaveBeenCalledTimes(1)
  })

  it('prellena los campos desde la URL sin ejecutar búsqueda automática', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        urlValues={{ ...EMPTY_SEARCH_FORM_VALUES, q: 'informe', type: 'news', section: 'noticias' }}
      />,
    )
    const dialog = await openPanel(user)

    expect(within(dialog).getByLabelText('Texto')).toHaveValue('informe')
    expect(within(dialog).getByLabelText('Tipo')).toHaveValue('news')
    expect(within(dialog).getByLabelText('Sección')).toHaveValue('noticias')
    expect(mocks.searchPortal).not.toHaveBeenCalled()
  })
})
