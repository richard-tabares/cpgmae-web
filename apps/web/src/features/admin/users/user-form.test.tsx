import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Role } from '@cpgmae/contracts/rbac'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { UserForm } from './user-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const ROLE: Role = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  slug: 'admin',
  name: 'Administrador',
  description: 'Acceso total',
  isSystem: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderForm(roles: Role[] = [ROLE]) {
  return render(
    <ToastProvider>
      <UserForm roles={roles} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('UserForm', () => {
  it('crea un usuario y muestra la contraseña temporal una sola vez', async () => {
    const user = userEvent.setup()
    mocks.adminMutate.mockResolvedValue({
      data: { user: { id: ROLE.id }, temporaryPassword: 'Temp-Pass-1234' },
    })

    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Ada Lovelace')
    await user.type(
      screen.getByLabelText('Correo electrónico (obligatorio)'),
      'ada@example.test',
    )
    await user.click(screen.getByLabelText('Administrador'))
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(await screen.findByText('Temp-Pass-1234')).toBeInTheDocument()
    expect(screen.getByText(/no volverá a mostrarse/)).toBeInTheDocument()
    expect(mocks.adminMutate).toHaveBeenCalledTimes(1)
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('exige al menos un rol antes de enviar', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Ada Lovelace')
    await user.type(
      screen.getByLabelText('Correo electrónico (obligatorio)'),
      'ada@example.test',
    )
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(await screen.findByText('Asigna al menos un rol.')).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })
})
