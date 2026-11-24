import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Role } from '@cpgmae/contracts/rbac'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { RoleRowActions } from './role-row-actions'

const mocks = vi.hoisted(() => ({
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutateVoid: mocks.adminMutateVoid }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function role(overrides: Partial<Role> = {}): Role {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    slug: 'editor',
    name: 'Editor',
    description: null,
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderActions(value: Role) {
  return render(
    <ToastProvider>
      <RoleRowActions role={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('RoleRowActions', () => {
  it('elimina un rol personalizado tras confirmar', async () => {
    const user = userEvent.setup()
    const remove = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ delete: remove }, {}),
    )

    renderActions(role())

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(remove).toHaveBeenCalledWith(
      `/admin/roles/${role().id}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('no ofrece eliminar un rol del sistema', () => {
    renderActions(role({ isSystem: true }))

    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })
})
