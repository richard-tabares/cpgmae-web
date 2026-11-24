import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TransparencyItem, TransparencySection } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { TransparencyManager } from './transparency-manager'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  adminMutateVoid: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({
  adminMutate: mocks.adminMutate,
  adminMutateVoid: mocks.adminMutateVoid,
}))
vi.mock('@/lib/api/client', () => ({
  createBrowserApi: () => ({ get: mocks.search }),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const SECTION_ID = '123e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '223e4567-e89b-42d3-a456-426614174000'
const CONTENT_ID = '323e4567-e89b-42d3-a456-426614174000'

const SECTION: TransparencySection = {
  id: SECTION_ID,
  code: 'info-entidad',
  name: 'Información de la entidad',
  description: 'Datos institucionales.',
  position: 1,
  isMandatory: true,
  legalBasis: 'Resolución 1519 de 2020',
  notApplicable: false,
  justification: null,
  itemCount: 2,
  recentItems: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function item(overrides: Partial<TransparencyItem> = {}): TransparencyItem {
  return {
    id: ITEM_ID,
    sectionId: SECTION_ID,
    contentType: 'page',
    contentId: CONTENT_ID,
    position: 0,
    contentTitle: 'Primer contenido',
    contentSummary: null,
    contentUrl: '/institucional/primero',
    contentPublishedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderManager(items: TransparencyItem[] = [item()]) {
  return render(
    <ToastProvider>
      <TransparencyManager sections={[SECTION]} items={items} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('TransparencyManager', () => {
  it('exige justificación al marcar una sección como no aplica', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => Promise.resolve({ data: SECTION }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ patch }, {}),
    )

    renderManager()
    await user.click(screen.getByRole('button', { name: 'Editar Información de la entidad' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByLabelText('Marcar como no aplica'))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(
      within(dialog).getByText('La justificación es obligatoria cuando no aplica.'),
    ).toBeInTheDocument()
    expect(patch).not.toHaveBeenCalled()

    await user.type(
      within(dialog).getByLabelText('Justificación (obligatorio)'),
      'No aplica para esta entidad.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(patch).toHaveBeenCalledWith(
      `/admin/transparency/sections/${SECTION_ID}`,
      expect.objectContaining({
        notApplicable: true,
        justification: 'No aplica para esta entidad.',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('busca contenido publicado y lo asocia a la sección', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: item() }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )
    mocks.search.mockResolvedValue({
      data: {
        items: [
          {
            id: CONTENT_ID,
            type: 'page',
            title: 'Página de prueba',
            summary: null,
            url: '/institucional/pagina',
            publishedAt: '2026-01-01T00:00:00.000Z',
            category: null,
            section: null,
            highlight: '',
          },
        ],
        facets: { type: [], section: [], category: [], year: [] },
      },
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    })

    renderManager([])
    await user.click(
      screen.getByRole('button', { name: 'Agregar ítem a Información de la entidad' }),
    )
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await user.click(await within(dialog).findByRole('radio', { name: 'Página de prueba' }))
    await user.click(within(dialog).getByRole('button', { name: 'Agregar ítem' }))

    expect(mocks.search).toHaveBeenCalledWith('/search', expect.anything(), {
      query: { type: 'page', pageSize: 10, q: undefined },
    })
    expect(post).toHaveBeenCalledWith(
      '/admin/transparency/items',
      { sectionId: SECTION_ID, contentType: 'page', contentId: CONTENT_ID },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('guarda el nuevo orden de los ítems', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )
    const first = item()
    const second = item({
      id: '423e4567-e89b-42d3-a456-426614174000',
      position: 1,
      contentTitle: 'Segundo contenido',
      contentUrl: '/institucional/segundo',
    })

    renderManager([first, second])
    await user.click(screen.getByRole('button', { name: 'Subir Segundo contenido' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/transparency/items/order',
      {
        items: [
          { id: second.id, position: 0 },
          { id: first.id, position: 1 },
        ],
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('muestra las secciones sin ítems y la explicación estructural', () => {
    renderManager([])

    expect(screen.getByText('Sin ítems')).toBeInTheDocument()
    expect(screen.getByText('Sección sin ítems')).toBeInTheDocument()
    expect(screen.getByText(/Las diez secciones legales no se pueden eliminar/)).toBeInTheDocument()
  })
})
