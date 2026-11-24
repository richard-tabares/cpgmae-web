import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Role } from '@cpgmae/contracts/rbac'
import type { User } from '@cpgmae/contracts/users'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { UserRowActions } from './user-row-actions'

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

const ROLE: Role = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  slug: 'admin',
  name: 'Administrador',
  description: null,
  isSystem: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const USER: User = {
  id: '223e4567-e89b-42d3-a456-426614174000',
  name: 'Ada Lovelace',
  email: 'ada@example.test',
  emailVerified: true,
  twoFactorEnabled: false,
  mustChangePassword: false,
  isActive: true,
  roles: [{ id: ROLE.id, slug: ROLE.slug, name: ROLE.name }],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderActions(value: User = USER, isSelf = false) {
  return render(
    <ToastProvider>
      <UserRowActions user={value} roles={[ROLE]} canWrite isSelf={isSelf} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('UserRowActions', () => {
  it('desactiva un usuario tras confirmar', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderActions()

    await user.click(screen.getByRole('button', { name: 'Desactivar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/users/${USER.id}/deactivate`,
      {},
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('solicita el restablecimiento de contraseña', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderActions()

    await user.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Enviar instrucciones' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/users/${USER.id}/reset-password`,
      {},
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('no ofrece desactivar la propia cuenta', () => {
    renderActions(USER, true)

    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument()
  })
})
