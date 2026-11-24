import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { NormComment } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { NormCommentRowActions } from './norm-comment-row-actions'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function comment(overrides: Partial<NormComment> = {}): NormComment {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    normId: '223e4567-e89b-42d3-a456-426614174000',
    parentId: '323e4567-e89b-42d3-a456-426614174000',
    commentType: 'comentario',
    title: null,
    authorName: 'Ciudadanía',
    authorEmail: 'ciudadania@example.test',
    body: 'Comentario',
    status: 'pendiente',
    moderatedBy: null,
    moderatedAt: null,
    commentPeriodStart: '2026-01-01',
    commentPeriodEnd: '2026-12-31',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderActions(value: NormComment) {
  return render(
    <ToastProvider>
      <NormCommentRowActions comment={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('NormCommentRowActions', () => {
  it('aprueba un comentario pendiente', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => Promise.resolve({ data: comment({ status: 'aprobado' }), meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ patch }, {}),
    )

    renderActions(comment())

    await user.click(screen.getByRole('button', { name: 'Aprobar' }))

    expect(patch).toHaveBeenCalledWith(
      '/admin/norms/comments/123e4567-e89b-42d3-a456-426614174000',
      { status: 'aprobado' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('no permite volver a moderar un comentario aprobado', () => {
    renderActions(comment({ status: 'aprobado' }))

    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument()
  })
})
