import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  TransparencyItem,
  TransparencySection,
  TransparencySubsection,
} from '@cpgmae/contracts/mission'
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
const SUBSECTION_ID = '223e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '323e4567-e89b-42d3-a456-426614174000'
const CONTENT_ID = '423e4567-e89b-42d3-a456-426614174000'

function subsection(
  overrides: Partial<TransparencySubsection> = {},
): TransparencySubsection {
  return {
    id: SUBSECTION_ID,
    sectionId: SECTION_ID,
    name: 'Información general',
    description: 'Datos institucionales.',
    position: 0,
    itemCount: 1,
    recentItems: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function section(overrides: Partial<TransparencySection> = {}): TransparencySection {
  return {
    id: SECTION_ID,
    code: 'info-entidad',
    name: 'Información de la entidad',
    description: 'Datos institucionales.',
    position: 1,
    isMandatory: true,
    legalBasis: 'Resolución 1519 de 2020',
    notApplicable: false,
    justification: null,
    itemCount: 1,
    recentItems: [],
    subsections: [subsection()],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function item(overrides: Partial<TransparencyItem> = {}): TransparencyItem {
  return {
    id: ITEM_ID,
    subsectionId: SUBSECTION_ID,
    contentType: 'page',
    contentId: CONTENT_ID,
    position: 0,
    contentTitle: 'Primer contenido',
    contentSummary: null,
    contentUrl: '/institucional/primero',
    contentPublishedAt: '2026-01-01T00:00:00.000Z',
    isExternal: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderManager(
  items: TransparencyItem[] = [item()],
  sections: TransparencySection[] = [section()],
) {
  return render(
    <ToastProvider>
      <TransparencyManager sections={sections} items={items} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('TransparencyManager', () => {
  it('exige justificación al marcar una sección como no aplica', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => Promise.resolve({ data: section() }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ patch }, {}),
    )

    renderManager()
    await user.click(screen.getByRole('button', { name: 'Editar sección' }))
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

  it('crea una subsección dentro de la sección general', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: subsection() }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post }, {}),
    )

    renderManager([])
    await user.click(screen.getByRole('button', { name: 'Agregar subsección' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nombre de la subsección (obligatorio)'), 'Normas')
    await user.type(within(dialog).getByLabelText('Descripción'), 'Normas vigentes.')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar subsección' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/transparency/sections/${SECTION_ID}/subsections`,
      { name: 'Normas', description: 'Normas vigentes.' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('busca un medio de Medios y lo asocia a la subsección', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: item({ contentType: 'media' }) }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post }, {}),
    )
    mocks.search.mockResolvedValue({
      data: {
        items: [
          {
            contentId: CONTENT_ID,
            contentType: 'media',
            title: 'Informe de gestión',
            contentPublishedAt: '2026-01-01T00:00:00.000Z',
            status: 'public',
            url: `/api/v1/media/${CONTENT_ID}`,
            detail: 'Documento',
          },
        ],
      },
      meta: {},
    })

    renderManager([])
    await user.click(screen.getByRole('button', { name: 'Agregar ítem' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Buscar' }))
    await user.click(await within(dialog).findByRole('radio', { name: /Informe de gestión/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Agregar ítem' }))

    expect(mocks.search).toHaveBeenCalledWith('/admin/transparency/content', expect.anything(), {
      query: { contentType: 'media', q: undefined },
    })
    expect(post).toHaveBeenCalledWith(
      '/admin/transparency/items',
      { subsectionId: SUBSECTION_ID, contentType: 'media', contentId: CONTENT_ID },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('agrega un enlace interno o externo como ítem', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: item({ contentType: 'link' }) }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post }, {}),
    )

    renderManager([])
    await user.click(screen.getByRole('button', { name: 'Agregar ítem' }))
    const dialog = screen.getByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Tipo de ítem'), 'link')
    await user.type(within(dialog).getByLabelText('Título (obligatorio)'), 'Portal externo')
    await user.type(within(dialog).getByLabelText('URL (obligatorio)'), 'https://example.test')
    await user.type(within(dialog).getByLabelText('Descripción'), 'Enlace de interés.')
    await user.click(within(dialog).getByRole('button', { name: 'Agregar ítem' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/transparency/items',
      {
        subsectionId: SUBSECTION_ID,
        contentType: 'link',
        title: 'Portal externo',
        url: 'https://example.test',
        summary: 'Enlace de interés.',
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('oculta Agregar ítem cuando la subsección ya tiene uno y permite retirarlo', async () => {
    const user = userEvent.setup()
    const del = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ delete: del }, {}),
    )

    renderManager([item()])

    expect(screen.queryByRole('button', { name: 'Agregar ítem' })).not.toBeInTheDocument()
    expect(screen.getByText('Primer contenido')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retirar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))

    expect(del).toHaveBeenCalledWith(
      `/admin/transparency/items/${ITEM_ID}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('muestra secciones y subsecciones sin ítems y la explicación estructural', () => {
    renderManager(
      [],
      [section({ itemCount: 0, subsections: [subsection({ itemCount: 0 })] })],
    )

    expect(screen.getAllByText('Sin ítems').length).toBeGreaterThan(0)
    expect(screen.getByText('Subsección sin ítems')).toBeInTheDocument()
    expect(screen.getByText(/Las diez secciones legales no se pueden eliminar/)).toBeInTheDocument()
  })
})
