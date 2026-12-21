import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Plan } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { PlanRowActions } from './plan-row-actions'

const mocks = vi.hoisted(() => ({
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutateVoid: mocks.adminMutateVoid }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    type: 'plan_accion',
    name: 'Plan',
    period: '2026',
    year: 2026,
    validityStart: null,
    validityEnd: null,
    mediaId: null,
    slug: 'plan',
    url: '/planes-y-proyectos/planes/plan',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function renderActions(value: Plan) {
  return render(
    <ToastProvider>
      <PlanRowActions plan={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('PlanRowActions', () => {
  it('retira el plan tras confirmar', async () => {
    const user = userEvent.setup()
    const deleteRequest = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ delete: deleteRequest }, {}),
    )

    renderActions(plan())

    await user.click(screen.getByRole('button', { name: 'Retirar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))

    expect(deleteRequest).toHaveBeenCalledWith(
      `/admin/plans/${plan().id}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('restaura el plan', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ post }, {}),
    )

    renderActions(plan({ deletedAt: '2026-01-02T00:00:00.000Z' }))

    await user.click(screen.getByRole('button', { name: 'Restaurar' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/plans/${plan().id}/restore`,
      {},
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
