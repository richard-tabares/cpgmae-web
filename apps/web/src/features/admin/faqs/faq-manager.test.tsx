import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Faq } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { FaqManager } from './faq-manager'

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

function faq(overrides: Partial<Faq> = {}): Faq {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    question: '¿Cómo radicar?',
    answerHtml: '<p>Por el portal.</p>',
    answerText: 'Por el portal.',
    category: 'PQRSD',
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function renderManager(faqs: Faq[]) {
  return render(
    <ToastProvider>
      <FaqManager faqs={faqs} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('FaqManager', () => {
  it('valida y crea una pregunta', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: { id: 'faq-1' }, meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderManager([])

    await user.click(screen.getByRole('button', { name: 'Crear pregunta' }))
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(mocks.adminMutate).not.toHaveBeenCalled()

    const [question] = screen.getAllByLabelText('Pregunta (obligatorio)')
    const [category] = screen.getAllByLabelText('Categoría (obligatorio)')
    const [answer] = screen.getAllByLabelText('Respuesta (obligatorio)')
    await user.type(question as HTMLElement, '¿Nueva pregunta?')
    await user.type(category as HTMLElement, 'General')
    await user.type(answer as HTMLElement, '<p>Respuesta</p>')
    await user.click(screen.getByRole('button', { name: 'Crear pregunta' }))

    expect(post).toHaveBeenCalledWith(
      '/admin/faqs',
      expect.objectContaining({
        question: '¿Nueva pregunta?',
        category: 'General',
        answerHtml: '<p>Respuesta</p>',
      }),
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('reordena preguntas de la misma categoría', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
    )
    const first = faq({ id: '123e4567-e89b-42d3-a456-426614174000', question: 'Primera', position: 0 })
    const second = faq({
      id: '223e4567-e89b-42d3-a456-426614174000',
      question: 'Segunda',
      position: 1,
    })

    renderManager([first, second])

    const row = screen.getByText('Segunda').closest('tr')
    expect(row).not.toBeNull()
    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Subir' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/faqs/order',
      {
        items: [
          { id: second.id, position: 0 },
          { id: first.id, position: 1 },
        ],
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
