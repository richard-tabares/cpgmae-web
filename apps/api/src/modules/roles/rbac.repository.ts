import { and, asc, count, eq, ilike, inArray, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export type RbacDb = NodePgDatabase<typeof schema>

type ListFilters = {
  q?: string
  offset: number
  limit: number
}

export function createRbacRepository(db: RbacDb) {
  return {
    listRoles: async ({ q, offset, limit }: ListFilters) => {
      const condition =
        q === undefined
          ? undefined
          : or(ilike(schema.roles.name, `%${q}%`), ilike(schema.roles.slug, `%${q}%`))
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.roles)
          .where(condition)
          .orderBy(asc(schema.roles.name))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(schema.roles).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findRoleById: async (id: string) => {
      const [row] = await db.select().from(schema.roles).where(eq(schema.roles.id, id)).limit(1)
      return row
    },
    findRoleBySlug: async (slug: string) => {
      const [row] = await db.select().from(schema.roles).where(eq(schema.roles.slug, slug)).limit(1)
      return row
    },
    createRole: async (values: typeof schema.roles.$inferInsert) => {
      const [row] = await db.insert(schema.roles).values(values).returning()
      return row
    },
    updateRole: async (id: string, patch: Partial<typeof schema.roles.$inferInsert>) => {
      const [row] = await db
        .update(schema.roles)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.roles.id, id))
        .returning()
      return row
    },
    deleteRole: async (id: string) => {
      await db.delete(schema.roles).where(eq(schema.roles.id, id))
    },
    countRoleUsers: async (roleId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.userRoles)
        .where(eq(schema.userRoles.roleId, roleId))
      return row?.total ?? 0
    },
    listRolePermissions: async (roleId: string) => {
      return db
        .select({
          id: schema.permissions.id,
          key: schema.permissions.key,
          resource: schema.permissions.resource,
          action: schema.permissions.action,
          description: schema.permissions.description,
          createdAt: schema.permissions.createdAt,
          updatedAt: schema.permissions.updatedAt,
        })
        .from(schema.rolePermissions)
        .innerJoin(
          schema.permissions,
          eq(schema.permissions.id, schema.rolePermissions.permissionId),
        )
        .where(eq(schema.rolePermissions.roleId, roleId))
        .orderBy(asc(schema.permissions.key))
    },
    replaceRolePermissions: async (roleId: string, permissionIds: string[]) => {
      await db.delete(schema.rolePermissions).where(eq(schema.rolePermissions.roleId, roleId))
      if (permissionIds.length === 0) return
      await db.insert(schema.rolePermissions).values(
        permissionIds.map((permissionId) => ({
          roleId,
          permissionId,
        })),
      )
    },
    listPermissions: async ({ q, offset, limit }: ListFilters) => {
      const condition =
        q === undefined
          ? undefined
          : or(
              ilike(schema.permissions.key, `%${q}%`),
              ilike(schema.permissions.description, `%${q}%`),
            )
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.permissions)
          .where(condition)
          .orderBy(asc(schema.permissions.key))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(schema.permissions).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findPermissionById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.permissions)
        .where(eq(schema.permissions.id, id))
        .limit(1)
      return row
    },
    findPermissionByKey: async (key: string) => {
      const [row] = await db
        .select()
        .from(schema.permissions)
        .where(eq(schema.permissions.key, key))
        .limit(1)
      return row
    },
    findPermissionsByIds: async (ids: string[]) => {
      if (ids.length === 0) return []
      return db
        .select({ id: schema.permissions.id })
        .from(schema.permissions)
        .where(inArray(schema.permissions.id, ids))
    },
    createPermission: async (values: typeof schema.permissions.$inferInsert) => {
      const [row] = await db.insert(schema.permissions).values(values).returning()
      return row
    },
    updatePermission: async (
      id: string,
      patch: Partial<typeof schema.permissions.$inferInsert>,
    ) => {
      const [row] = await db
        .update(schema.permissions)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.permissions.id, id))
        .returning()
      return row
    },
    deletePermission: async (id: string) => {
      await db.delete(schema.permissions).where(eq(schema.permissions.id, id))
    },
    countPermissionUsage: async (permissionId: string) => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.rolePermissions)
        .where(eq(schema.rolePermissions.permissionId, permissionId))
      return row?.total ?? 0
    },
    hasSystemAllKey: () => and(eq(schema.permissions.key, 'system:all')),
  }
}
