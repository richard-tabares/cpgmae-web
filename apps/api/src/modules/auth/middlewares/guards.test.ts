import type { NextFunction, Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { AppError } from '../../../http/errors/app-error.js'
import type { AuthContext, AuthContextService } from '../auth-context.js'
import { createRequirePermission } from './require-permission.js'
import { createRequireRole } from './require-role.js'
import { createRequireSession } from './require-session.js'

function createContext(overrides: Partial<AuthContext> = {}): AuthContext {
  const now = Date.now()
  return {
    user: {
      id: '123e4567-e89b-42d3-a456-426614174000',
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
    roles: ['admin'],
    permissions: ['system:all'],
    mfaRequired: false,
    mustChangePassword: false,
    ...overrides,
  }
}

function createService(context: AuthContext | null): AuthContextService {
  return {
    fromHeaders: () => Promise.resolve(context),
    fromRequest: () => Promise.resolve(context),
  }
}

function createMocks() {
  const next = vi.fn()
  return {
    next,
    nextFunction: next as unknown as NextFunction,
    request: {} as Request,
    response: {} as Response,
  }
}

function lastError(next: ReturnType<typeof vi.fn>): AppError {
  const error: unknown = (next.mock.calls[0] as unknown[] | undefined)?.[0]
  expect(error).toBeInstanceOf(AppError)
  return error as AppError
}

describe('requireSession', () => {
  it('guarda el contexto en la solicitud', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext()

    await createRequireSession(createService(context))(request, response, nextFunction)

    expect(request.auth).toBe(context)
    expect(next).toHaveBeenCalledWith()
  })

  it('responde 401 sin sesión', async () => {
    const { next, nextFunction, request, response } = createMocks()

    await createRequireSession(createService(null))(request, response, nextFunction)

    expect(lastError(next).code).toBe('UNAUTHORIZED')
  })

  it('rechaza una sesión con más de 7 días', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext({
      session: {
        ...createContext().session,
        createdAt: new Date(Date.now() - 8 * 86_400_000),
      },
    })

    await createRequireSession(createService(context))(request, response, nextFunction)

    expect(lastError(next).code).toBe('UNAUTHORIZED')
    expect(lastError(next).details).toEqual({ reason: 'session_expired' })
  })
})

describe('requirePermission', () => {
  it('permite el acceso con system:all', async () => {
    const { next, nextFunction, request, response } = createMocks()

    await createRequirePermission(createService(createContext()), 'content:read')(
      request,
      response,
      nextFunction,
    )

    expect(next).toHaveBeenCalledWith()
  })

  it('rechaza un permiso faltante', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext({ permissions: [] })

    await createRequirePermission(createService(context), 'content:read')(
      request,
      response,
      nextFunction,
    )

    const error = lastError(next)
    expect(error.code).toBe('FORBIDDEN')
    expect(error.details).toEqual({
      reason: 'permission_denied',
      requiredPermissions: ['content:read'],
    })
  })

  it('rechaza cuando el administrador no tiene MFA', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext({ mfaRequired: true })

    await createRequirePermission(createService(context), 'content:read')(
      request,
      response,
      nextFunction,
    )

    const error = lastError(next)
    expect(error.code).toBe('FORBIDDEN')
    expect(error.details).toEqual({ reason: 'mfa_required' })
  })
})

describe('requireRole', () => {
  it('permite el acceso con el rol requerido', async () => {
    const { next, nextFunction, request, response } = createMocks()

    await createRequireRole(createService(createContext()), 'admin')(
      request,
      response,
      nextFunction,
    )

    expect(next).toHaveBeenCalledWith()
  })

  it('rechaza un rol faltante', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext({ roles: [] })

    await createRequireRole(createService(context), 'admin')(request, response, nextFunction)

    const error = lastError(next)
    expect(error.code).toBe('FORBIDDEN')
    expect(error.details).toEqual({ reason: 'role_required', requiredRoles: ['admin'] })
  })

  it('rechaza cuando falta MFA', async () => {
    const { next, nextFunction, request, response } = createMocks()
    const context = createContext({ roles: ['admin'], mfaRequired: true })

    await createRequireRole(createService(context), 'admin')(request, response, nextFunction)

    expect(lastError(next).details).toEqual({ reason: 'mfa_required' })
  })
})
