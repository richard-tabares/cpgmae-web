import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DirectoryEntry } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { DirectoryManager } from './directory-manager'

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

function entry(overrides: Partial<DirectoryEntry> = {}): DirectoryEntry {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    dependency: 'Secretaría General',
    name: 'Ana Pérez',
    address: 'Calle 1 # 2-3',
    phone: '5550101',
    email: 'ana@example.test',
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function renderManager(entries: DirectoryEntry[], canWrite = true) {
  return render(
    <ToastProvider>
      <DirectoryManager entries={entries} canWrite={canWrite} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('DirectoryManager', () => {
  it('valida y crea un registro del directorio', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'directory-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderManager([])

    await user.click(screen.getByRole('button', { name: 'Crear registro' }))
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()

    const form = screen
      .getByRole('heading', { name: 'Nuevo registro del directorio' })
      .closest('form')
    expect(form).not.toBeNull()
    await user.type(
      within(form as HTMLElement).getByLabelText('Dependencia (obligatorio)'),
      'Secretaría General',
    )
    await user.type(
      within(form as HTMLElement).getByLabelText('Nombre (obligatorio)'),
      'Ana Pérez',
    )
    await user.type(
      within(form as HTMLElement).getByLabelText('Teléfono (obligatorio)'),
      '5550101',
    )
    await user.type(
      within(form as HTMLElement).getByLabelText('Email (obligatorio)'),
      'ana@example.test',
    )
    await user.click(screen.getByRole('button', { name: 'Crear registro' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/directories',
      expect.objectContaining({
        dependency: 'Secretaría General',
        name: 'Ana Pérez',
        address: null,
        phone: '5550101',
        email: 'ana@example.test',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('reordena registros activos', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )
    const first = entry()
    const second = entry({
      id: '223e4567-e89b-42d3-a456-426614174000',
      dependency: 'Oficina de Comunicaciones',
      name: 'Luis Gómez',
      position: 1,
    })

    renderManager([first, second])

    const row = screen.getByText('Luis Gómez').closest('tr')
    expect(row).not.toBeNull()
    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Subir' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/directories/order',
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

  it('muestra modo de solo lectura sin formulario ni acciones', () => {
    renderManager([entry()], false)

    expect(screen.getByText('Solo lectura')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Crear registro' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
  })
})
