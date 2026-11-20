import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type * as schema from '../../db/schema/index.js'
import { createAuthAuditHook } from './audit-hooks.js'

function createDb() {
  const values = vi.fn(() => Promise.resolve())
  const insert = vi.fn(() => ({ values }))
  return { db: { insert } as unknown as NodePgDatabase<typeof schema>, values }
}

const logger = { error: vi.fn() } as unknown as Logger

function createContext(path: string, userId?: string) {
  return {
    path,
    headers: new Headers({
      'x-request-id': 'req-1',
      'user-agent': 'vitest',
      'x-forwarded-for': '127.0.0.1, 10.0.0.1',
    }),
    context: {
      session: userId === undefined ? null : { user: { id: userId } },
      newSession: null,
    },
  }
}

function runHook(db: NodePgDatabase<typeof schema>, context: unknown) {
  const hook = createAuthAuditHook({ db, logger })
  return (hook as unknown as (ctx: unknown) => Promise<unknown>)(context)
}

describe('createAuthAuditHook', () => {
  it('audita el cambio de contraseña', async () => {
    const { db, values } = createDb()

    await runHook(db, createContext('/change-password', 'user-1'))

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: 'user-1',
        action: 'auth.password_changed',
        entityType: 'users',
        entityId: 'user-1',
        ipAddress: '127.0.0.1',
        userAgent: 'vitest',
        requestId: 'req-1',
      }),
    )
  })

  it('audita MFA enable y disable', async () => {
    const { db, values } = createDb()

    await runHook(db, createContext('/two-factor/enable', 'user-1'))
    await runHook(db, createContext('/two-factor/disable', 'user-1'))

    expect(values).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ action: 'auth.mfa_enabled' }),
    )
    expect(values).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ action: 'auth.mfa_disabled' }),
    )
  })

  it('ignora rutas no auditadas', async () => {
    const { db, values } = createDb()

    await runHook(db, createContext('/sign-in/email', 'user-1'))

    expect(values).not.toHaveBeenCalled()
  })

  it('ignora eventos sin usuario', async () => {
    const { db, values } = createDb()

    await runHook(db, createContext('/change-password'))

    expect(values).not.toHaveBeenCalled()
  })
})
