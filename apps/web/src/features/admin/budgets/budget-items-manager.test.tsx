import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BudgetDetail, BudgetItem } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { BudgetItemsManager } from './budget-items-manager'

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

const BUDGET_ID = '123e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '223e4567-e89b-42d3-a456-426614174000'

function item(overrides: Partial<BudgetItem> = {}): BudgetItem {
  return {
    id: ITEM_ID,
    budgetId: BUDGET_ID,
    code: '1001',
    name: 'Personal',
    category: 'gasto',
    assignedAmount: '1000.00',
    executedAmount: '500.00',
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function budget(items: BudgetItem[]): BudgetDetail {
  return {
    id: BUDGET_ID,
    year: 2026,
    approvedTotal: '1000.00',
    executedTotal: '500.00',
    notes: null,
    url: '/presupuesto/2026',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    items,
  }
}

function renderManager(value: BudgetDetail) {
  return render(
    <ToastProvider>
      <BudgetItemsManager budget={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('BudgetItemsManager', () => {
  it('agrega un rubro', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: item(), meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderManager(budget([]))

    await user.type(screen.getAllByLabelText('Código (obligatorio)')[0]!, '2001')
    await user.type(screen.getAllByLabelText('Concepto (obligatorio)')[0]!, 'Servicios')
    await user.type(screen.getAllByLabelText('Valor asignado')[0]!, '2500.00')
    await user.click(screen.getByRole('button', { name: 'Agregar rubro' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/budgets/${BUDGET_ID}/items`,
      expect.objectContaining({
        code: '2001',
        name: 'Servicios',
        category: 'gasto',
        assignedAmount: '2500.00',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('retira un rubro', async () => {
    const user = userEvent.setup()
    const deleteRequest = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ delete: deleteRequest }, {}),
    )

    renderManager(budget([item()]))

    await user.click(screen.getByRole('button', { name: 'Retirar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))

    expect(deleteRequest).toHaveBeenCalledWith(
      `/admin/budgets/${BUDGET_ID}/items/${ITEM_ID}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
