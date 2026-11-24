/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createFaqsService } from './faqs.service.js'

const FAQ_ID = '123e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function faqRow(overrides: Record<string, unknown> = {}) {
  return {
    id: FAQ_ID,
    question: '¿Cómo radicar?',
    answerHtml: '<p>Por el portal.</p>',
    answerText: 'Por el portal.',
    category: 'PQRSD',
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = faqRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => row),
    maxPosition: vi.fn(async () => 2),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = faqRow(values)
      return row
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      row = { ...row, ...patch }
      return row
    }),
    softDelete: vi.fn(async () => {
      row = { ...row, deletedAt: new Date() }
      return row
    }),
    restore: vi.fn(async () => {
      row = { ...row, deletedAt: null }
      return row
    }),
    reorder: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createFaqsService({ repository: repository as never, audit })
  return { service, repository, audit }
}

describe('servicio de FAQ', () => {
  it('crea FAQ con posición automática y respuesta saneada', async () => {
    const { service } = setup()
    const faq = await service.create(
      {
        question: '¿Cómo radicar?',
        answerHtml: '<p>Por el portal.</p><script>alert(1)</script>',
        category: 'PQRSD',
      },
      actor,
    )
    expect(faq.position).toBe(3)
    expect(faq.answerHtml).not.toContain('script')
  })

  it('rechaza respuestas vacías', async () => {
    const { service } = setup()
    await expect(
      service.create(
        { question: 'Vacía', answerHtml: '<script>x</script>', category: 'PQRSD' },
        actor,
      ),
    ).rejects.toThrow('vacía')
  })

  it('actualiza, lista y consulta FAQ', async () => {
    const { service, repository } = setup()
    await expect(service.update(FAQ_ID, { question: 'Nueva' }, actor)).resolves.toMatchObject({
      question: 'Nueva',
    })
    repository.findById.mockResolvedValueOnce(faqRow({ deletedAt: new Date() }))
    await expect(service.update(FAQ_ID, { question: 'X' }, actor)).rejects.toThrow('eliminada')
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getById(FAQ_ID)).resolves.toMatchObject({ id: FAQ_ID })
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(FAQ_ID)).rejects.toThrow('No se encontró')
  })

  it('elimina FAQ existentes y rechaza inexistentes', async () => {
    const { service, repository } = setup()
    await expect(service.delete(FAQ_ID, actor)).resolves.toBeUndefined()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.delete(FAQ_ID, actor)).rejects.toThrow('No se encontró')
  })
})

describe('servicio de FAQ — restauración y orden', () => {
  it('restaura una FAQ eliminada', async () => {
    const { service, repository, audit } = setup()
    repository.findById.mockResolvedValueOnce(faqRow({ deletedAt: new Date() }))

    const restored = await service.restore(FAQ_ID, actor)

    expect(restored.deletedAt).toBeNull()
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'faq.restored' }),
    )
  })

  it('reordena FAQs existentes', async () => {
    const { service, repository, audit } = setup()

    await service.reorderItems({ items: [{ id: FAQ_ID, position: 1 }] }, actor)

    expect(repository.reorder).toHaveBeenCalledWith([{ id: FAQ_ID, position: 1 }])
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'faq.reordered' }),
    )
  })

  it('rechaza reordenar FAQs eliminadas o repetidas', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(faqRow({ deletedAt: new Date() }))
    await expect(
      service.reorderItems({ items: [{ id: FAQ_ID, position: 0 }] }, actor),
    ).rejects.toThrow('eliminada')

    await expect(
      service.reorderItems(
        {
          items: [
            { id: FAQ_ID, position: 0 },
            { id: FAQ_ID, position: 1 },
          ],
        },
        actor,
      ),
    ).rejects.toThrow('repetir')
  })
})

describe('servicio de FAQ — ramas adicionales', () => {
  it('respeta posición explícita y actualiza respuesta, categoría y orden', async () => {
    const { service } = setup()
    const faq = await service.create(
      {
        question: 'Explícita',
        answerHtml: '<p>Respuesta</p>',
        category: 'General',
        position: 9,
      },
      actor,
    )
    expect(faq.position).toBe(9)
    await expect(
      service.update(FAQ_ID, { answerHtml: '<p>Nueva</p>', category: 'Otra', position: 2 }, actor),
    ).resolves.toMatchObject({ category: 'Otra', position: 2 })
    await expect(
      service.update(FAQ_ID, { answerHtml: '<script>x</script>' }, actor),
    ).rejects.toThrow('vacía')
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
  })
})
