import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Request } from 'express'
import { describe, expect, it, vi } from 'vitest'
import type * as schema from '../../db/schema/index.js'
import type { Auth } from './auth.js'
import { createAuthContextService } from './auth-context.js'

function roleQuery(rows: Array<{ role: string }>) {
  const orderBy = vi.fn(() => Promise.resolve(rows))
  const where = vi.fn(() => ({ orderBy }))
  const innerJoin = vi.fn(() => ({ where }))
  const from = vi.fn(() => ({ innerJoin }))
  return { from }
}

function permissionQuery(rows: Array<{ permission: string }>) {
  const orderBy = vi.fn(() => Promise.resolve(rows))
  const where = vi.fn(() => ({ orderBy }))
  const secondJoin = vi.fn(() => ({ where }))
  const firstJoin = vi.fn(() => ({ innerJoin: secondJoin }))
  const from = vi.fn(() => ({ innerJoin: firstJoin }))
  return { from }
}

function userQuery(isActive = true, mustChangePassword = false) {
  const limit = vi.fn(() => Promise.resolve([{ isActive, mustChangePassword }]))
  const where = vi.fn(() => ({ limit }))
  const from = vi.fn(() => ({ where }))
  return { from }
}

const session = {
  user: {
    id: '123e4567-e89b-42d3-a456-426614174000',
    name: 'Administrador',
    email: 'admin@example.test',
    emailVerified: true,
    image: null,
    twoFactorEnabled: false,
  },
  session: {
    id: '223e4567-e89b-42d3-a456-426614174000',
    createdAt: new Date('2026-11-19T11:00:00.000Z'),
    expiresAt: new Date('2026-11-19T19:00:00.000Z'),
  },
}

function createService(sessionValue: typeof session | null, isActive = true) {
  const select = vi.fn(() => userQuery(isActive))
  const selectDistinct = vi
    .fn()
    .mockReturnValueOnce(roleQuery([{ role: 'admin' }]))
    .mockReturnValueOnce(permissionQuery([{ permission: 'system:all' }]))
  const db = { select, selectDistinct } as unknown as NodePgDatabase<typeof schema>
  const auth = {
    api: { getSession: vi.fn(() => Promise.resolve(sessionValue)) },
  } as unknown as Auth

  return createAuthContextService({ auth, db })
}

describe('createAuthContextService', () => {
  it('construye el contexto con roles, permisos y MFA pendiente', async () => {
    const context = await createService(session).fromHeaders(new Headers())

    expect(context).toEqual({
      user: {
        id: session.user.id,
        name: 'Administrador',
        email: 'admin@example.test',
        emailVerified: true,
        image: null,
        twoFactorEnabled: false,
      },
      session: {
        id: session.session.id,
        createdAt: session.session.createdAt,
        expiresAt: session.session.expiresAt,
      },
      roles: ['admin'],
      permissions: ['system:all'],
      mfaRequired: true,
      mustChangePassword: false,
    })
  })

  it('devuelve null sin sesión', async () => {
    await expect(createService(null).fromHeaders(new Headers())).resolves.toBeNull()
  })

  it('devuelve null para un usuario inactivo', async () => {
    await expect(createService(session, false).fromHeaders(new Headers())).resolves.toBeNull()
  })

  it('convierte los encabezados de Express', async () => {
    const context = await createService(session).fromRequest({
      headers: { cookie: 'cpgmae.session_token=test' },
    } as unknown as Request)

    expect(context?.user.email).toBe('admin@example.test')
  })
})
