import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { createAuditService } from './audit.js'

function createDb(values: () => Promise<unknown>) {
  const insert = vi.fn(() => ({ values }))
  return {
    db: { insert } as unknown as NodePgDatabase<typeof schema>,
    insert,
  }
}

const logger = { error: vi.fn() } as unknown as Logger

describe('createAuditService', () => {
  it('inserta el evento de auditoría', async () => {
    const values = vi.fn(() => Promise.resolve())
    const { db, insert } = createDb(values)
    const audit = createAuditService({ db, logger })

    await audit.record({
      actorUserId: '123e4567-e89b-42d3-a456-426614174000',
      action: 'auth.password_changed',
      entityType: 'users',
      entityId: '123e4567-e89b-42d3-a456-426614174000',
      after: { passwordChanged: true },
      requestId: 'req-1',
    })

    expect(insert).toHaveBeenCalledWith(schema.auditLog)
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'auth.password_changed',
        entityType: 'users',
        requestId: 'req-1',
      }),
    )
  })

  it('registra el fallo sin lanzar', async () => {
    const error = new Error('db caída')
    const { db } = createDb(() => Promise.reject(error))
    const audit = createAuditService({ db, logger })

    await expect(
      audit.record({ action: 'auth.mfa_enabled', entityType: 'users' }),
    ).resolves.toBeUndefined()
    expect(logger.error).toHaveBeenCalled()
  })
})
