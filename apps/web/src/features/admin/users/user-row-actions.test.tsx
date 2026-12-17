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

const EDITOR_ROLE: Role = {
  ...ROLE,
  id: '323e4567-e89b-42d3-a456-426614174000',
  slug: 'editor',
  name: 'Editor',
  isSystem: false,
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

const NON_ADMIN_USER: User = {
  ...USER,
  id: '423e4567-e89b-42d3-a456-426614174000',
  roles: [{ id: EDITOR_ROLE.id, slug: EDITOR_ROLE.slug, name: EDITOR_ROLE.name }],
}

function renderActions(value: User = USER, isSelf = false, canDelete = true) {
  return render(
    <ToastProvider>
      <UserRowActions
        user={value}
        roles={[ROLE, EDITOR_ROLE]}
        canWrite
        canDelete={canDelete}
        isSelf={isSelf}
      />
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

  it('elimina un usuario no administrador tras confirmar', async () => {
    const user = userEvent.setup()
    const deleteRequest = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ delete: deleteRequest }, {}),
    )

    renderActions(NON_ADMIN_USER)

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(deleteRequest).toHaveBeenCalledWith(
      `/admin/users/${NON_ADMIN_USER.id}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('oculta eliminar para administradores y para sesiones sin rol admin', () => {
    renderActions(USER)
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()

    renderActions(NON_ADMIN_USER, false, false)
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })

  it('asocia el formulario de edición con la fila correcta cuando hay varios usuarios', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => Promise.resolve({ data: USER, meta: {} }))
    const put = vi.fn(() => Promise.resolve({ data: NON_ADMIN_USER, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ patch, put }, {}),
    )

    render(
      <ToastProvider>
        <UserRowActions
          user={USER}
          roles={[ROLE, EDITOR_ROLE]}
          canWrite
          canDelete
          isSelf={false}
        />
        <UserRowActions
          user={NON_ADMIN_USER}
          roles={[ROLE, EDITOR_ROLE]}
          canWrite
          canDelete
          isSelf={false}
        />
      </ToastProvider>,
    )

    await user.click(screen.getAllByRole('button', { name: 'Editar' })[1]!)
    const dialog = screen.getByRole('dialog')
    const nameInput = within(dialog).getByLabelText('Nombre (obligatorio)')
    await user.clear(nameInput)
    await user.type(nameInput, 'Grace Hopper')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(patch).toHaveBeenCalledWith(
      `/admin/users/${NON_ADMIN_USER.id}`,
      { name: 'Grace Hopper' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(put).toHaveBeenCalledWith(
      `/admin/users/${NON_ADMIN_USER.id}/roles`,
      { roleIds: [EDITOR_ROLE.id] },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('usa el estilo terciario en acciones no destructivas', () => {
    renderActions(NON_ADMIN_USER)

    expect(screen.getByRole('button', { name: 'Editar' })).toHaveClass('bg-transparent')
    expect(screen.getByRole('button', { name: 'Restablecer contraseña' })).toHaveClass(
      'bg-transparent',
    )
  })
})
