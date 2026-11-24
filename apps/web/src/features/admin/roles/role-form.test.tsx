import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { RoleForm } from './role-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

afterEach(() => {
  vi.clearAllMocks()
})

describe('RoleForm', () => {
  it('crea un rol y navega a su detalle', async () => {
    const user = userEvent.setup()
    const roleId = '123e4567-e89b-42d3-a456-426614174000'
    mocks.adminMutate.mockResolvedValue({ data: { id: roleId } })

    render(
      <ToastProvider>
        <RoleForm />
      </ToastProvider>,
    )

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Editor')
    await user.click(screen.getByRole('button', { name: 'Generar desde el nombre' }))
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    expect(mocks.adminMutate).toHaveBeenCalledTimes(1)
    expect(mocks.push).toHaveBeenCalledWith(`/gestion/roles/${roleId}`)
  })

  it('valida el slug antes de guardar', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <RoleForm />
      </ToastProvider>,
    )

    await user.type(screen.getByLabelText('Nombre (obligatorio)'), 'Editor')
    await user.type(screen.getByLabelText('Slug (obligatorio)'), 'Editor inválido')
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    expect(
      await screen.findByText('Usa minúsculas, números y guiones.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })
})
