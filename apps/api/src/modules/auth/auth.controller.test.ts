import type { Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { AppError } from '../../http/errors/app-error.js'
import { authMeResponseSchema } from '@cpgmae/contracts/auth'
import type { AuthContext } from './auth-context.js'
import { getMeController } from './auth.controller.js'

function createContext(): AuthContext {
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
      createdAt: new Date('2026-11-19T11:00:00.000Z'),
      expiresAt: new Date('2026-11-19T19:00:00.000Z'),
    },
    roles: ['admin'],
    permissions: ['system:all'],
    mfaRequired: false,
    mustChangePassword: false,
  }
}

function createResponse() {
  const json = vi.fn()
  const status = vi.fn(() => ({ json }))
  return { json, status, response: { status } as unknown as Response }
}

describe('getMeController', () => {
  it('rechaza una solicitud sin contexto', () => {
    const { response } = createResponse()
    const request = { requestId: 'req-1' } as unknown as Request

    expect(() => getMeController(request, response)).toThrow(AppError)
  })

  it('responde el contexto sin token de sesión', () => {
    const context = createContext()
    const { json, status, response } = createResponse()
    const request = { auth: context, requestId: 'req-1' } as unknown as Request

    getMeController(request, response)

    expect(status).toHaveBeenCalledWith(200)
    const payload = json.mock.calls[0]?.[0] as unknown
    expect(authMeResponseSchema.parse(payload)).toBeDefined()
    expect(JSON.stringify(payload)).not.toContain('token')
  })
})
