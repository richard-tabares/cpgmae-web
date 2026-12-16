import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PermanentDeleteAction } from './permanent-delete-action'

const mocks = vi.hoisted(() => ({
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({
  adminMutateVoid: mocks.adminMutateVoid,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function renderAction(options: { deleted?: boolean; canPurge?: boolean } = {}) {
  return render(
    <ToastProvider>
      <PermanentDeleteAction
        path="/admin/pages/123e4567-e89b-42d3-a456-426614174000/permanent"
        resourceLabel="página"
        confirmText="Institucional"
        consequences="Se eliminará la página."
        deleted={options.deleted ?? true}
        canPurge={options.canPurge ?? true}
      />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PermanentDeleteAction', () => {
  it('solo aparece para registros retirados y usuarios con permiso', () => {
    const active = renderAction({ deleted: false })
    expect(
      screen.queryByRole('button', { name: 'Eliminar definitivamente' }),
    ).not.toBeInTheDocument()
    active.unmount()

    renderAction({ canPurge: false })
    expect(
      screen.queryByRole('button', { name: 'Eliminar definitivamente' }),
    ).not.toBeInTheDocument()
  })

  it('exige escribir el texto exacto y llama al endpoint definitivo', async () => {
    const user = userEvent.setup()
    const deleteRequest = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ delete: deleteRequest }, {}),
    )

    renderAction()
    await user.click(screen.getByRole('button', { name: 'Eliminar definitivamente' }))

    const dialog = screen.getByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Eliminar definitivamente' })
    expect(confirm).toBeDisabled()

    const input = within(dialog).getByLabelText(/Escribe "Institucional" para confirmar/)
    await user.type(input, 'Institucional')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    expect(deleteRequest).toHaveBeenCalledWith(
      '/admin/pages/123e4567-e89b-42d3-a456-426614174000/permanent',
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('muestra el error del servicio sin cerrar el diálogo', async () => {
    const user = userEvent.setup()
    mocks.adminMutateVoid.mockRejectedValueOnce(new Error('El medio está en uso'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    renderAction()
    await user.click(screen.getByRole('button', { name: 'Eliminar definitivamente' }))
    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByLabelText(/Escribe "Institucional" para confirmar/),
      'Institucional',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar definitivamente' }))

    expect(await within(dialog).findByText('Ocurrió un error inesperado. Inténtalo de nuevo.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    consoleSpy.mockRestore()
  })
})
