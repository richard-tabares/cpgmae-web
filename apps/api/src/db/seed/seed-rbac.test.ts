import { describe, expect, it } from 'vitest'
import type { BasePermission, SystemRole } from './rbac-catalog.js'
import type { RbacSeedStore } from './seed-rbac.js'
import { BASE_PERMISSIONS } from './rbac-catalog.js'
import { seedRbac } from './seed-rbac.js'

function createMemoryStore() {
  const roles = new Map<string, SystemRole>()
  const systemRoles = new Set<string>()
  const permissions = new Map<string, BasePermission>()
  const assignments = new Map<string, readonly string[]>()

  const store: RbacSeedStore = {
    upsertRole: (role) => {
      roles.set(role.slug, role)
      systemRoles.add(role.slug)
      return Promise.resolve(role.slug)
    },
    upsertPermission: (permission) => {
      permissions.set(permission.key, permission)
      return Promise.resolve(permission.key)
    },
    deleteSystemRolesExcept: (roleSlugs) => {
      for (const slug of [...systemRoles]) {
        if (!roleSlugs.includes(slug)) {
          systemRoles.delete(slug)
          roles.delete(slug)
          assignments.delete(slug)
        }
      }
      return Promise.resolve()
    },
    deleteUnusedPermissionsExcept: (permissionKeys) => {
      const used = new Set([...assignments.values()].flat())
      for (const key of [...permissions.keys()]) {
        if (!permissionKeys.includes(key) && !used.has(key)) {
          permissions.delete(key)
        }
      }
      return Promise.resolve()
    },
    replaceSystemRolePermissions: (roleSlug, permissionKeys) => {
      assignments.set(roleSlug, [...permissionKeys])
      return Promise.resolve()
    },
  }

  return { assignments, permissions, roles, store, systemRoles }
}

describe('seedRbac', () => {
  it('crea el rol administrador y su permiso global', async () => {
    const { assignments, permissions, roles, store } = createMemoryStore()

    const result = await seedRbac(store)

    expect(result).toEqual({
      roles: 1,
      permissions: BASE_PERMISSIONS.length,
      assignments: 1,
    })
    expect([...roles.keys()]).toEqual(['admin'])
    expect(permissions.has('system:all')).toBe(true)
    expect(assignments.get('admin')).toEqual(['system:all'])
  })

  it('es idempotente al ejecutarse dos veces', async () => {
    const { assignments, permissions, roles, store } = createMemoryStore()

    await seedRbac(store)
    await seedRbac(store)

    expect(roles.size).toBe(1)
    expect(permissions.size).toBe(BASE_PERMISSIONS.length)
    expect(assignments.get('admin')).toEqual(['system:all'])
  })

  it('elimina roles del sistema obsoletos', async () => {
    const { assignments, roles, store } = createMemoryStore()
    roles.set('superadmin', {
      slug: 'superadmin',
      name: 'Superadministrador',
      description: 'Rol anterior.',
    })
    assignments.set('superadmin', ['system:all'])
    await store.upsertRole({
      slug: 'superadmin',
      name: 'Superadministrador',
      description: 'Rol anterior.',
    })

    await seedRbac(store)

    expect(roles.has('superadmin')).toBe(false)
    expect(assignments.has('superadmin')).toBe(false)
    expect(roles.has('admin')).toBe(true)
  })

  it('conserva roles personalizados y sus asignaciones', async () => {
    const { assignments, permissions, roles, store } = createMemoryStore()
    roles.set('custom', {
      slug: 'custom',
      name: 'Personalizado',
      description: 'Rol creado por la entidad.',
    })
    permissions.set('content:read', {
      key: 'content:read',
      resource: 'content',
      action: 'read',
      description: 'Consultar contenido.',
    })
    assignments.set('custom', ['content:read'])

    await seedRbac(store)

    expect(roles.get('custom')?.name).toBe('Personalizado')
    expect(assignments.get('custom')).toEqual(['content:read'])
    expect(permissions.has('content:read')).toBe(true)
  })
})
