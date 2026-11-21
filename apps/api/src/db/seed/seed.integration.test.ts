import { count, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import * as schema from '../schema/index.js'
import { withRollbackTransaction } from '../test/helpers.js'
import { BASE_PERMISSIONS } from './rbac-catalog.js'
import { createDrizzleRbacStore } from './drizzle-rbac-store.js'
import { seedRbac } from './seed-rbac.js'

describe('seed RBAC', () => {
  it('crea el rol administrador y su permiso global de forma idempotente', async () => {
    await withRollbackTransaction(async (db) => {
      const store = createDrizzleRbacStore(db)

      const first = await seedRbac(store)
      const second = await seedRbac(store)

      const [roleCount] = await db.select({ value: count() }).from(schema.roles)
      const [permissionCount] = await db.select({ value: count() }).from(schema.permissions)
      const [assignmentCount] = await db.select({ value: count() }).from(schema.rolePermissions)

      expect(first).toEqual({
        roles: 1,
        permissions: BASE_PERMISSIONS.length,
        assignments: 1,
      })
      expect(second).toEqual(first)
      expect(roleCount?.value).toBe(1)
      expect(permissionCount?.value).toBe(BASE_PERMISSIONS.length)
      expect(assignmentCount?.value).toBe(1)
    })
  })

  it('asigna system:all solo al administrador', async () => {
    await withRollbackTransaction(async (db) => {
      await seedRbac(createDrizzleRbacStore(db))

      const rows = await db
        .select({
          role: schema.roles.slug,
          permission: schema.permissions.key,
        })
        .from(schema.rolePermissions)
        .innerJoin(schema.roles, eq(schema.rolePermissions.roleId, schema.roles.id))
        .innerJoin(
          schema.permissions,
          eq(schema.rolePermissions.permissionId, schema.permissions.id),
        )
        .where(eq(schema.permissions.key, 'system:all'))

      expect(rows).toEqual([{ role: 'admin', permission: 'system:all' }])
    })
  })

  it('elimina roles del sistema obsoletos', async () => {
    await withRollbackTransaction(async (db) => {
      await db
        .insert(schema.roles)
        .values({
          slug: 'superadmin',
          name: 'Superadministrador',
          description: 'Rol anterior.',
          isSystem: true,
        })
        .onConflictDoNothing()

      await seedRbac(createDrizzleRbacStore(db))

      const obsolete = await db
        .select({ slug: schema.roles.slug })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'superadmin'))

      expect(obsolete).toEqual([])
    })
  })

  it('conserva roles personalizados y sus asignaciones', async () => {
    await withRollbackTransaction(async (db) => {
      const [customRole] = await db
        .insert(schema.roles)
        .values({
          slug: 'custom',
          name: 'Personalizado',
          description: 'Rol de la entidad.',
          isSystem: false,
        })
        .returning({ id: schema.roles.id })
      const [permission] = await db
        .insert(schema.permissions)
        .values({
          key: 'content:read',
          resource: 'content',
          action: 'read',
          description: 'Consultar contenido.',
        })
        .returning({ id: schema.permissions.id })

      if (customRole === undefined || permission === undefined) {
        throw new Error('Faltan datos de prueba')
      }

      await db
        .insert(schema.rolePermissions)
        .values({ roleId: customRole.id, permissionId: permission.id })
      await seedRbac(createDrizzleRbacStore(db))

      const assignments = await db
        .select({ permissionId: schema.rolePermissions.permissionId })
        .from(schema.rolePermissions)
        .where(eq(schema.rolePermissions.roleId, customRole.id))

      expect(assignments).toEqual([{ permissionId: permission.id }])

      const customPermission = await db
        .select({ key: schema.permissions.key })
        .from(schema.permissions)
        .where(eq(schema.permissions.key, 'content:read'))

      expect(customPermission).toEqual([{ key: 'content:read' }])
    })
  })
})
