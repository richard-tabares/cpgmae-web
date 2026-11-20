import { describe, expect, it } from 'vitest'
import { hasPermission, isMfaRequired, isSessionExpired } from './authorization.js'

describe('hasPermission', () => {
  it('concede cualquier permiso con system:all', () => {
    expect(hasPermission(['system:all'], ['content:read'])).toBe(true)
  })

  it('exige todos los permisos solicitados', () => {
    expect(hasPermission(['content:read'], ['content:read', 'content:update'])).toBe(false)
    expect(hasPermission(['content:read', 'content:update'], ['content:read'])).toBe(true)
  })

  it('sin permisos no concede nada', () => {
    expect(hasPermission([], ['content:read'])).toBe(false)
  })
})

describe('isMfaRequired', () => {
  it('exige MFA al administrador sin segundo factor', () => {
    expect(isMfaRequired(['admin'], false)).toBe(true)
  })

  it('no exige MFA si ya está enrolado', () => {
    expect(isMfaRequired(['admin'], true)).toBe(false)
  })

  it('no exige MFA a un usuario sin rol administrativo', () => {
    expect(isMfaRequired([], false)).toBe(false)
  })
})

describe('isSessionExpired', () => {
  const now = new Date('2026-11-19T12:00:00.000Z')

  it('acepta una sesión dentro de los 7 días', () => {
    expect(isSessionExpired(new Date('2026-11-15T12:00:00.000Z'), now)).toBe(false)
  })

  it('rechaza una sesión con más de 7 días', () => {
    expect(isSessionExpired(new Date('2026-11-11T12:00:00.000Z'), now)).toBe(true)
  })
})
