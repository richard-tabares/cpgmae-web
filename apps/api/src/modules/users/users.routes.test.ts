import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import { createFakeDatabase } from '../../db/test/fake-database.js'
import type { AuthContext, AuthContextService } from '../auth/auth-context.js'
import type { UsersService } from './users.service.js'
import type { Container } from '../../container.js'

const USER_ID = '123e4567-e89b-42d3-a456-426614174000'

function context(
  mustChangePassword = false,
  roles: string[] = ['admin'],
  permissions: string[] = roles.includes('admin') ? ['system:all'] : ['users:read', 'users:write'],
): AuthContext {
  const now = Date.now()
  return {
    user: {
      id: USER_ID,
      name: 'Administrador',
      email: 'admin@example.test',
      emailVerified: true,
      image: null,
      twoFactorEnabled: true,
    },
    session: {
      id: '223e4567-e89b-42d3-a456-426614174000',
      createdAt: new Date(now - 60_000),
      expiresAt: new Date(now + 60 * 60_000),
    },
    roles,
    permissions,
    mfaRequired: false,
    mustChangePassword,
  }
}

function authContextService(value: AuthContext | null): AuthContextService {
  return {
    fromHeaders: () => Promise.resolve(value),
    fromRequest: () => Promise.resolve(value),
  }
}

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    name: 'Administrador',
    email: 'admin@example.test',
    emailVerified: true,
    twoFactorEnabled: true,
    mustChangePassword: false,
    isActive: true,
    roles: [{ id: '323e4567-e89b-42d3-a456-426614174000', slug: 'admin', name: 'Administrador' }],
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
    ...overrides,
  }
}

async function csrf(agent: ReturnType<typeof request.agent>) {
  const response = await agent.get('/api/v1/security/csrf')
  return {
    Origin: 'http://localhost:3000',
    'x-csrf-token': (response.body as { data: { token: string } }).data.token,
  }
}

function createAppWith(service: Partial<UsersService>, value: AuthContext | null = context()) {
  const base = createContainer(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_VERSION: 'test',
      DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    }),
    { database: createFakeDatabase() },
  )
  const container: Container = {
    ...base,
    authContextService: authContextService(value),
    usersService: service as UsersService,
  }
  return createApp(container)
}

describe('rutas administrativas de usuarios', () => {
  it('lista usuarios para un administrador con permisos', async () => {
    const list = vi.fn().mockResolvedValue({
      items: [user()],
      meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    })
    const response = await request(createAppWith({ list })).get('/api/v1/admin/users')

    expect(response.status).toBe(200)
    const body = response.body as unknown as { data: Array<{ email: string }> }
    expect(body.data[0]?.email).toBe('admin@example.test')
  })

  it('responde 401 sin sesión', async () => {
    const response = await request(createAppWith({}, null)).get('/api/v1/admin/users')
    expect(response.status).toBe(401)
  })

  it('bloquea rutas si el cambio de contraseña está pendiente', async () => {
    const response = await request(createAppWith({}, context(true))).get('/api/v1/admin/users')

    expect(response.status).toBe(403)
    const body = response.body as unknown as { error: { details?: { reason?: string } } }
    expect(body.error.details?.reason).toBe('password_change_required')
  })

  it('valida el cuerpo al crear un usuario', async () => {
    const agent = request.agent(createAppWith({}))
    const headers = await csrf(agent)
    const response = await agent.post('/api/v1/admin/users').set(headers).send({ name: '' })

    expect(response.status).toBe(400)
    const body = response.body as unknown as { error: { code: string } }
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('exige al menos un rol al crear un usuario', async () => {
    const agent = request.agent(createAppWith({}))
    const headers = await csrf(agent)
    const response = await agent.post('/api/v1/admin/users').set(headers).send({
      name: 'Nuevo',
      email: 'nuevo@example.test',
      password: 'temporal-12345',
      roleIds: [],
    })

    expect(response.status).toBe(400)
  })

  it('permite a un administrador eliminar un usuario', async () => {
    const remove = vi.fn().mockResolvedValue(undefined)
    const agent = request.agent(createAppWith({ remove }))
    const headers = await csrf(agent)
    const response = await agent.delete(`/api/v1/admin/users/${USER_ID}`).set(headers)

    expect(response.status).toBe(204)
    expect(remove).toHaveBeenCalledWith(USER_ID, expect.objectContaining({ userId: USER_ID }))
  })

  it('bloquea la eliminación para roles distintos de admin', async () => {
    const remove = vi.fn().mockResolvedValue(undefined)
    const agent = request.agent(
      createAppWith({ remove }, context(false, ['editor'], ['users:read', 'users:write'])),
    )
    const headers = await csrf(agent)
    const response = await agent.delete(`/api/v1/admin/users/${USER_ID}`).set(headers)

    expect(response.status).toBe(403)
    expect(remove).not.toHaveBeenCalled()
  })

  it('crea un usuario y devuelve la contraseña temporal', async () => {
    const create = vi.fn().mockResolvedValue({ user: user(), temporaryPassword: 'temporal-12345' })
    const agent = request.agent(createAppWith({ create }))
    const headers = await csrf(agent)
    const response = await agent
      .post('/api/v1/admin/users')
      .set(headers)
      .send({
        name: 'Nuevo',
        email: 'nuevo@example.test',
        password: 'temporal-12345',
        roleIds: ['323e4567-e89b-42d3-a456-426614174000'],
      })

    expect(response.status).toBe(201)
    const body = response.body as unknown as { data: { temporaryPassword: string } }
    expect(body.data.temporaryPassword).toBe('temporal-12345')
  })
})
