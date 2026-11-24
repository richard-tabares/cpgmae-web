import type { AuthMeData } from '@cpgmae/contracts/auth'
import { describe, expect, it } from 'vitest'
import { canWrite, hasAnyPermission, hasPermission } from './permissions'

function session(permissions: string[]): AuthMeData {
  return { permissions } as AuthMeData
}

describe('permisos del panel', () => {
  it('concede todo con system:all', () => {
    expect(hasPermission(session(['system:all']), 'pages:read')).toBe(true)
    expect(canWrite(session(['system:all']), 'pqrsd')).toBe(true)
  })

  it('exige el permiso exacto', () => {
    expect(hasPermission(session(['pages:read']), 'pages:read')).toBe(true)
    expect(hasPermission(session(['pages:read']), 'pages:write')).toBe(false)
  })

  it('evalúa si tiene al menos uno', () => {
    expect(hasAnyPermission(session(['news:read']), ['pages:read', 'news:read'])).toBe(true)
    expect(hasAnyPermission(session(['news:read']), ['pages:read'])).toBe(false)
  })
})
