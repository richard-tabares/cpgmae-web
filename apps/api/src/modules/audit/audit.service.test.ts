import { describe, expect, it, vi } from 'vitest'
import { createAuditViewerService } from './audit.service.js'

const EVENT_ID = '123e4567-e89b-42d3-a456-426614174000'

function eventRow() {
  return {
    id: EVENT_ID,
    actorUserId: null,
    action: 'user.created',
    entityType: 'users',
    entityId: EVENT_ID,
    before: null,
    after: { email: 'admin@example.test' },
    ipAddress: '127.0.0.1',
    userAgent: 'test',
    requestId: 'req-1',
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
  }
}

function createRepository(overrides: Record<string, unknown> = {}) {
  return {
    list: vi.fn().mockResolvedValue({ rows: [eventRow()], total: 1 }),
    findById: vi.fn().mockResolvedValue(eventRow()),
    ...overrides,
  }
}

describe('visor de auditoría', () => {
  it('lista eventos con filtros y paginación', async () => {
    const service = createAuditViewerService({
      repository: createRepository(),
    })

    const result = await service.list({
      page: 1,
      pageSize: 20,
      action: 'user.created',
      from: '2026-11-20T00:00:00.000Z',
    })

    expect(result.items[0]?.action).toBe('user.created')
    expect(result.meta.total).toBe(1)
  })

  it('obtiene un evento y rechaza uno inexistente', async () => {
    const service = createAuditViewerService({
      repository: createRepository(),
    })

    expect((await service.getById(EVENT_ID)).id).toBe(EVENT_ID)

    const missing = createAuditViewerService({
      repository: createRepository({ findById: vi.fn().mockResolvedValue(undefined) }),
    })
    await expect(missing.getById(EVENT_ID)).rejects.toThrow('evento')
  })
})
