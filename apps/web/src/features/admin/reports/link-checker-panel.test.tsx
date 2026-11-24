import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LinkCheckerPanel } from './link-checker-panel'

const RESULT = {
  baseUrl: 'https://portal.test',
  pagesScanned: 4,
  linksChecked: 12,
  brokenLinks: [
    { from: 'https://portal.test/inicio', to: 'https://portal.test/falta', status: 404 },
  ],
  startedAt: '2026-11-21T10:00:00.000Z',
  finishedAt: '2026-11-21T10:00:05.000Z',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LinkCheckerPanel', () => {
  it('muestra origen, destino y estado de los enlaces rotos', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(RESULT)))
    vi.stubGlobal('fetch', fetchMock)

    render(<LinkCheckerPanel />)
    await user.click(screen.getByRole('button', { name: 'Verificar enlaces' }))

    const table = await screen.findByRole('table', { name: 'Enlaces rotos detectados' })
    expect(within(table).getByText('https://portal.test/inicio')).toBeInTheDocument()
    expect(within(table).getByText('https://portal.test/falta')).toBeInTheDocument()
    expect(within(table).getByText('404')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/gestion/reportes/enlaces',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('muestra conformidad cuando no hay enlaces rotos', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ ...RESULT, brokenLinks: [] }))),
    )

    render(<LinkCheckerPanel />)
    await user.click(screen.getByRole('button', { name: 'Verificar enlaces' }))

    expect(
      await screen.findByText('Conformidad: no hay enlaces rotos'),
    ).toBeInTheDocument()
  })

  it('muestra el error de conexión y permite reintentar', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(
        Response.json({
          error: {
            code: 'LINK_CHECK_FAILED',
            message: 'No fue posible verificar los enlaces. Revisa la conexión.',
          },
        }, { status: 503 }),
      )
    vi.stubGlobal('fetch', fetchMock)

    render(<LinkCheckerPanel />)
    await user.click(screen.getByRole('button', { name: 'Verificar enlaces' }))

    expect(await screen.findByText('Falló la verificación')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(
      await screen.findByText('No fue posible verificar los enlaces. Revisa la conexión.'),
    ).toBeInTheDocument()
  })
})
