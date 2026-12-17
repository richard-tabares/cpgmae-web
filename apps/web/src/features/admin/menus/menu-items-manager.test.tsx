import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Menu, MenuItem } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { MenuItemsManager } from './menu-items-manager'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({
  adminMutate: mocks.adminMutate,
  adminMutateVoid: mocks.adminMutateVoid,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const MENU_ID = '123e4567-e89b-42d3-a456-426614174000'

function item(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: '223e4567-e89b-42d3-a456-426614174000',
    menuId: MENU_ID,
    parentId: null,
    label: 'Inicio',
    linkType: 'internal',
    url: '/',
    target: '_self',
    position: 0,
    visible: true,
    warnings: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function menu(items: MenuItem[]): Menu {
  return {
    id: MENU_ID,
    name: 'Principal',
    slug: 'principal',
    location: 'header',
    items,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  }
}

function renderManager(value: Menu) {
  return render(
    <ToastProvider>
      <MenuItemsManager menu={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('MenuItemsManager', () => {
  it('valida y agrega un ítem', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'item-3' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderManager(menu([]))

    await user.click(screen.getByRole('button', { name: 'Agregar ítem' }))
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()

    const [labelInput] = screen.getAllByLabelText('Etiqueta (obligatorio)')
    const [urlInput] = screen.getAllByLabelText('URL (obligatorio)')
    await user.type(labelInput as HTMLElement, 'Noticias')
    await user.type(urlInput as HTMLElement, '/noticias')
    await user.click(screen.getByRole('button', { name: 'Agregar ítem' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/menus/${MENU_ID}/items`,
      expect.objectContaining({
        label: 'Noticias',
        url: '/noticias',
        linkType: 'internal',
        target: '_self',
        parentId: null,
        position: 0,
        visible: true,
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('reordena los hermanos al subir un ítem', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )
    const first = item({ id: '223e4567-e89b-42d3-a456-426614174000', label: 'Uno', position: 0 })
    const second = item({
      id: '323e4567-e89b-42d3-a456-426614174000',
      label: 'Dos',
      url: '/dos',
      position: 1,
    })

    renderManager(menu([first, second]))

    const card = screen
      .getAllByText('Dos')
      .map((element) => element.closest('li'))
      .find((element) => element !== null)
    expect(card).not.toBeNull()
    await user.click(within(card as HTMLElement).getByRole('button', { name: 'Subir' }))

    expect(put).toHaveBeenCalledWith(
      `/admin/menus/${MENU_ID}/items/order`,
      {
        items: [
          { id: second.id, position: 0 },
          { id: first.id, position: 1 },
        ],
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })
})
