import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@cpgmae/contracts/rbac'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { RolePermissionsForm } from './role-permissions-form'

const mocks = vi.hoisted(() => ({
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutateVoid: mocks.adminMutateVoid }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const PERMISSIONS: Permission[] = [
  {
    id: '123e4567-e89b-42d3-a456-426614174000',
    key: 'users:read',
    resource: 'users',
    action: 'read',
    description: 'Ver usuarios',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '223e4567-e89b-42d3-a456-426614174000',
    key: 'users:write',
    resource: 'users',
    action: 'write',
    description: 'Editar usuarios',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

afterEach(() => {
  vi.clearAllMocks()
})

describe('RolePermissionsForm', () => {
  it('guarda los permisos seleccionados', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )

    render(
      <ToastProvider>
        <RolePermissionsForm
          roleId="323e4567-e89b-42d3-a456-426614174000"
          permissions={PERMISSIONS}
          selectedIds={[PERMISSIONS[0]!.id]}
          canWrite
        />
      </ToastProvider>,
    )

    expect(screen.getByLabelText('users:read')).toBeChecked()
    await user.click(screen.getByLabelText('users:write'))
    await user.click(screen.getByRole('button', { name: 'Guardar permisos' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/roles/323e4567-e89b-42d3-a456-426614174000/permissions',
      { permissionIds: [PERMISSIONS[0]!.id, PERMISSIONS[1]!.id] },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
