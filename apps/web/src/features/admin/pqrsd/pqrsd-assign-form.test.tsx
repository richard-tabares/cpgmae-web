import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PqrsdAdminAssignee } from '@cpgmae/contracts/pqrsd'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PqrsdAssignForm } from './pqrsd-assign-form'
import { ASSIGNEE_ID, pqrsdDetail } from './pqrsd-test-fixtures'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const ASSIGNEES: PqrsdAdminAssignee[] = [
  { id: ASSIGNEE_ID, name: 'Responsable', email: 'responsable@example.test' },
]

afterEach(() => {
  vi.clearAllMocks()
})

describe('PqrsdAssignForm', () => {
  it('exige seleccionar un responsable y luego lo asigna', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: pqrsdDetail() }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    render(
      <ToastProvider>
        <PqrsdAssignForm
          detail={pqrsdDetail({ assignedToId: null, assignedTo: null })}
          assignees={ASSIGNEES}
          canAssign
        />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Asignar' }))
    expect(
      await screen.findByText('Debes indicar exactamente un responsable.'),
    ).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()

    await user.selectOptions(screen.getByLabelText('Responsable (obligatorio)'), ASSIGNEE_ID)
    await user.type(screen.getByLabelText('Motivo'), 'Turno asignado.')
    await user.click(screen.getByRole('button', { name: 'Asignar' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/pqrsd/123e4567-e89b-42d3-a456-426614174000/assign',
      { assignedTo: ASSIGNEE_ID, reason: 'Turno asignado.' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
