import { and, eq, inArray, notExists, notInArray } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Database } from '../client.js'
import * as schema from '../schema/index.js'
import type { BasePermission, SystemRole } from './rbac-catalog.js'
import { seedRbac, type RbacSeedStore, type SeedResult } from './seed-rbac.js'

const { permissions, rolePermissions, roles } = schema

type RbacStoreDb = Pick<NodePgDatabase<typeof schema>, 'delete' | 'insert' | 'select' | 'update'>

export function createDrizzleRbacStore(db: RbacStoreDb): RbacSeedStore {
  return {
    upsertRole: async (role: SystemRole) => {
      const [row] = await db
        .insert(roles)
        .values({
          slug: role.slug,
          name: role.name,
          description: role.description,
          isSystem: true,
        })
        .onConflictDoUpdate({
          target: roles.slug,
          set: {
            name: role.name,
            description: role.description,
            isSystem: true,
            updatedAt: new Date(),
          },
        })
        .returning({ id: roles.id })

      if (row === undefined) throw new Error(`No se pudo sembrar el rol ${role.slug}.`)
      return row.id
    },
    upsertPermission: async (permission: BasePermission) => {
      const [row] = await db
        .insert(permissions)
        .values({
          key: permission.key,
          resource: permission.resource,
          action: permission.action,
          description: permission.description,
        })
        .onConflictDoUpdate({
          target: permissions.key,
          set: {
            resource: permission.resource,
            action: permission.action,
            description: permission.description,
            updatedAt: new Date(),
          },
        })
        .returning({ id: permissions.id })

      if (row === undefined) throw new Error(`No se pudo sembrar el permiso ${permission.key}.`)
      return row.id
    },
    deleteSystemRolesExcept: async (roleSlugs) => {
      try {
        await db
          .delete(roles)
          .where(and(eq(roles.isSystem, true), notInArray(roles.slug, [...roleSlugs])))
      } catch (error) {
        throw new Error(
          'No se pudieron eliminar roles del sistema obsoletos. Revisa si tienen usuarios asignados.',
          { cause: error },
        )
      }
    },
    deleteUnusedPermissionsExcept: async (permissionKeys) => {
      await db
        .delete(permissions)
        .where(
          and(
            notInArray(permissions.key, [...permissionKeys]),
            notExists(
              db
                .select({ permissionId: rolePermissions.permissionId })
                .from(rolePermissions)
                .where(eq(rolePermissions.permissionId, permissions.id)),
            ),
          ),
        )
    },
    replaceSystemRolePermissions: async (roleSlug, permissionKeys) => {
      const [role] = await db
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.slug, roleSlug))
        .limit(1)

      if (role === undefined) throw new Error(`No existe el rol ${roleSlug}.`)

      const permissionRows = await db
        .select({ id: permissions.id, key: permissions.key })
        .from(permissions)
        .where(inArray(permissions.key, [...permissionKeys]))

      if (permissionRows.length !== permissionKeys.length) {
        throw new Error(`Faltan permisos para el rol ${roleSlug}.`)
      }

      await db.delete(rolePermissions).where(eq(rolePermissions.roleId, role.id))

      if (permissionRows.length > 0) {
        await db.insert(rolePermissions).values(
          permissionRows.map((permission) => ({
            roleId: role.id,
            permissionId: permission.id,
          })),
        )
      }
    },
  }
}

export async function seedRbacWithDrizzle(database: Database): Promise<SeedResult> {
  return database.db.transaction(async (transaction) => {
    return seedRbac(createDrizzleRbacStore(transaction))
  })
}
