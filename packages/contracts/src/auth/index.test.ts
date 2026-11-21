import { describe, expect, it } from 'vitest'
import { authMeDataSchema, authMeResponseSchema, authUserSchema } from './index.js'

const validUser = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  name: 'Administrador',
  email: 'admin@example.test',
  emailVerified: true,
  image: null,
  twoFactorEnabled: true,
}

describe('authUserSchema', () => {
  it('acepta un usuario válido', () => {
    expect(authUserSchema.parse(validUser)).toEqual(validUser)
  })

  it('rechaza un correo inválido', () => {
    expect(authUserSchema.safeParse({ ...validUser, email: 'no-es-correo' }).success).toBe(false)
  })
})

describe('authMeDataSchema', () => {
  const validData = {
    user: validUser,
    session: {
      id: '223e4567-e89b-42d3-a456-426614174000',
      createdAt: '2026-11-19T12:00:00.000Z',
      expiresAt: '2026-11-19T20:00:00.000Z',
    },
    roles: ['admin'],
    permissions: ['system:all'],
    mfaRequired: false,
    mustChangePassword: false,
  }

  it('acepta el contexto de autenticación', () => {
    expect(authMeDataSchema.parse(validData)).toEqual(validData)
  })

  it('rechaza roles vacíos', () => {
    expect(authMeDataSchema.safeParse({ ...validData, roles: [''] }).success).toBe(false)
  })

  it('acepta el envelope de /me', () => {
    expect(authMeResponseSchema.parse({ data: validData, meta: {} })).toEqual({
      data: validData,
      meta: {},
    })
  })
})
