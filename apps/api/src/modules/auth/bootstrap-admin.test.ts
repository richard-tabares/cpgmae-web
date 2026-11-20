import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type * as schema from '../../db/schema/index.js'
import type { Auth } from './auth.js'
import type { AuditService } from './audit.js'
import { bootstrapAdmin } from './bootstrap-admin.js'

function selectChain(rows: unknown[]) {
  const limit = vi.fn(() => Promise.resolve(rows))
  const where = vi.fn(() => ({ limit }))
  const from = vi.fn(() => ({ where }))
  return { from }
}

function createDb(roleRows: unknown[], userRows: unknown[], assignedRows: unknown[]) {
  const select = vi
    .fn()
    .mockReturnValueOnce(selectChain(roleRows))
    .mockReturnValueOnce(selectChain(userRows))
  const returning = vi.fn(() => Promise.resolve(assignedRows))
  const insert = vi.fn(() => ({
    values: () => ({ onConflictDoNothing: () => ({ returning }) }),
  }))
  const update = vi.fn(() => ({ set: () => ({ where: () => Promise.resolve() }) }))
  const remove = vi.fn(() => ({ where: () => Promise.resolve() }))

  return {
    db: { delete: remove, insert, select, update } as unknown as NodePgDatabase<typeof schema>,
    insert,
    update,
  }
}

const logger = { info: vi.fn() } as unknown as Logger

describe('bootstrapAdmin', () => {
  it('crea el administrador y asigna el rol', async () => {
    const { db, insert, update } = createDb([{ id: 'role-1' }], [], [{ userId: 'user-1' }])
    const signUpEmail = vi.fn(() =>
      Promise.resolve({
        user: {
          id: 'user-1',
          name: 'Administrador',
          email: 'admin@example.test',
          emailVerified: false,
          image: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      }),
    )
    const auth = { api: { signUpEmail } } as unknown as Auth
    const audit = { record: vi.fn(() => Promise.resolve()) } as unknown as AuditService

    const result = await bootstrapAdmin(
      {
        email: 'Admin@Example.Test',
        name: 'Administrador',
        password: 'una-contraseña-segura',
      },
      { auth, db, audit, logger },
    )

    expect(result).toEqual({ userId: 'user-1', created: true, roleAssigned: true })
    expect(signUpEmail).toHaveBeenCalledWith({
      body: {
        name: 'Administrador',
        email: 'admin@example.test',
        password: 'una-contraseña-segura',
      },
    })
    expect(update).toHaveBeenCalled()
    expect(insert).toHaveBeenCalled()
    expect(audit.record).toHaveBeenCalledTimes(2)
  })

  it('es idempotente si el usuario y el rol ya existen', async () => {
    const { db, insert, update } = createDb(
      [{ id: 'role-1' }],
      [{ id: 'user-1', emailVerified: true }],
      [],
    )
    const signUpEmail = vi.fn()
    const auth = { api: { signUpEmail } } as unknown as Auth
    const audit = { record: vi.fn(() => Promise.resolve()) } as unknown as AuditService

    const result = await bootstrapAdmin(
      { email: 'admin@example.test', name: 'Administrador' },
      { auth, db, audit, logger },
    )

    expect(result).toEqual({ userId: 'user-1', created: false, roleAssigned: false })
    expect(signUpEmail).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
    expect(insert).toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  it('falla si no existe el rol admin', async () => {
    const { db } = createDb([], [], [])
    const auth = { api: { signUpEmail: vi.fn() } } as unknown as Auth
    const audit = { record: vi.fn() } as unknown as AuditService

    await expect(
      bootstrapAdmin(
        { email: 'admin@example.test', name: 'Administrador', password: 'una-contraseña-segura' },
        { auth, db, audit, logger },
      ),
    ).rejects.toThrow(/rol admin/)
  })

  it('falla si falta la contraseña para un usuario nuevo', async () => {
    const { db } = createDb([{ id: 'role-1' }], [], [])
    const auth = { api: { signUpEmail: vi.fn() } } as unknown as Auth
    const audit = { record: vi.fn() } as unknown as AuditService

    await expect(
      bootstrapAdmin(
        { email: 'admin@example.test', name: 'Administrador' },
        { auth, db, audit, logger },
      ),
    ).rejects.toThrow(/BOOTSTRAP_ADMIN_PASSWORD/)
  })
})
