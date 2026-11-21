import { describe, expect, it } from 'vitest'
import {
  BASE_PERMISSIONS,
  PERMISSION_KEYS,
  ROLE_PERMISSIONS,
  SYSTEM_ROLES,
} from './rbac-catalog.js'

describe('catálogo RBAC', () => {
  it('contiene el rol administrador', () => {
    expect(SYSTEM_ROLES.map((role) => role.slug)).toEqual(['admin'])
  })

  it('contiene el permiso global y los permisos atómicos', () => {
    expect(BASE_PERMISSIONS[0]?.key).toBe('system:all')
    expect(PERMISSION_KEYS.has('system:all')).toBe(true)
    expect(PERMISSION_KEYS.has('users:write')).toBe(true)
    expect(PERMISSION_KEYS.has('pqrsd:export')).toBe(true)
    expect(PERMISSION_KEYS.size).toBe(BASE_PERMISSIONS.length)
  })

  it('asigna el permiso global al administrador', () => {
    expect(ROLE_PERMISSIONS).toEqual({ admin: ['system:all'] })
  })
})
