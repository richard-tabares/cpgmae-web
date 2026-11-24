import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type * as schema from '../../db/schema/index.js'
import { createPasswordStateHook } from './password-state-hooks.js'

function createDb() {
  const where = vi.fn(() => Promise.resolve())
  const set = vi.fn(() => ({ where }))
  const update = vi.fn(() => ({ set }))
  return { db: { update } as unknown as NodePgDatabase<typeof schema>, update, set, where }
}

const logger = { error: vi.fn() } as unknown as Logger

function createContext(path: string, userId?: string) {
  return {
    path,
    context: {
      session: userId === undefined ? null : { user: { id: userId } },
      newSession: null,
    },
  }
}

function runHook(db: NodePgDatabase<typeof schema>, context: unknown) {
  const hook = createPasswordStateHook({ db, logger })
  return (hook as unknown as (ctx: unknown) => Promise<unknown>)(context)
}

describe('createPasswordStateHook', () => {
  it('limpia mustChangePassword al cambiar la contraseña', async () => {
    const { db, update, set, where } = createDb()

    await runHook(db, createContext('/change-password', 'user-1'))

    expect(update).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ mustChangePassword: false }))
    expect(where).toHaveBeenCalledTimes(1)
  })

  it('ignora otras rutas', async () => {
    const { db, update } = createDb()

    await runHook(db, createContext('/two-factor/enable', 'user-1'))

    expect(update).not.toHaveBeenCalled()
  })

  it('ignora eventos sin usuario', async () => {
    const { db, update } = createDb()

    await runHook(db, createContext('/change-password'))

    expect(update).not.toHaveBeenCalled()
  })
})
