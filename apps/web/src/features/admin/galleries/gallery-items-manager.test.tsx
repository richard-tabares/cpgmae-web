import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Gallery, GalleryItem } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { GalleryItemsManager } from './gallery-items-manager'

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

function item(overrides: Partial<GalleryItem> = {}): GalleryItem {
  return {
    id: '223e4567-e89b-42d3-a456-426614174000',
    galleryId: '123e4567-e89b-42d3-a456-426614174000',
    mediaId: '323e4567-e89b-42d3-a456-426614174000',
    altText: 'Foto uno',
    caption: null,
    credit: null,
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function gallery(items: GalleryItem[]): Gallery {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    title: 'Galería',
    slug: 'galeria',
    description: null,
    coverMediaId: null,
    items,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  }
}

function renderManager(value: Gallery) {
  return render(
    <ToastProvider>
      <GalleryItemsManager gallery={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('GalleryItemsManager', () => {
  it('exige una imagen para agregar', async () => {
    const user = userEvent.setup()
    renderManager(gallery([]))

    await user.click(screen.getByRole('button', { name: 'Agregar imagen' }))

    expect(screen.getByText('Selecciona una imagen.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('reordena las imágenes', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )
    const first = item({ id: '223e4567-e89b-42d3-a456-426614174000', altText: 'Uno', position: 0 })
    const second = item({
      id: '423e4567-e89b-42d3-a456-426614174000',
      altText: 'Dos',
      position: 1,
    })

    renderManager(gallery([first, second]))

    const card = screen.getByText('Dos').closest('li')
    expect(card).not.toBeNull()
    await user.click(within(card as HTMLElement).getByRole('button', { name: 'Subir' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/galleries/123e4567-e89b-42d3-a456-426614174000/items/order',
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
})
