import { and, asc, count, eq, ilike, inArray, or } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

export type UsersDb = NodePgDatabase<typeof schema>

export type UserListFilters = {
  q?: string
  isActive?: boolean
  offset: number
  limit: number
}

export type UserRoleLink = {
  userId: string
  roleId: string
  slug: string
  name: string
}

export function createUsersRepository(db: UsersDb) {
  return {
    list: async ({ q, isActive, offset, limit }: UserListFilters) => {
      const condition = and(
        q === undefined
          ? undefined
          : or(ilike(schema.users.name, `%${q}%`), ilike(schema.users.email, `%${q}%`)),
        isActive === undefined ? undefined : eq(schema.users.isActive, isActive),
      )

      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.users)
          .where(condition)
          .orderBy(asc(schema.users.name))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(schema.users).where(condition),
      ])

      const links = await findRoleLinks(
        db,
        rows.map((row) => row.id),
      )

      return { rows, total: totals[0]?.total ?? 0, links }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1)
      return row
    },
    findByEmail: async (email: string) => {
      const [row] = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1)
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.users.$inferInsert>) => {
      const [row] = await db
        .update(schema.users)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.users.id, id))
        .returning()
      return row
    },
    deleteSessions: async (userId: string) => {
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId))
    },
    findRoleIds: async (roleIds: string[]) => {
      if (roleIds.length === 0) return []
      return db
        .select({ id: schema.roles.id, slug: schema.roles.slug })
        .from(schema.roles)
        .where(inArray(schema.roles.id, roleIds))
    },
    replaceRoles: async (userId: string, roleIds: string[], assignedBy: string) => {
      await db.delete(schema.userRoles).where(eq(schema.userRoles.userId, userId))
      if (roleIds.length === 0) return
      await db.insert(schema.userRoles).values(
        roleIds.map((roleId) => ({
          userId,
          roleId,
          assignedBy,
        })),
      )
    },
    roleLinks: async (userIds: string[]) => findRoleLinks(db, userIds),
    countActiveAdmins: async () => {
      const [row] = await db
        .select({ total: count() })
        .from(schema.users)
        .innerJoin(schema.userRoles, eq(schema.userRoles.userId, schema.users.id))
        .innerJoin(schema.roles, eq(schema.roles.id, schema.userRoles.roleId))
        .where(and(eq(schema.roles.slug, 'admin'), eq(schema.users.isActive, true)))
      return row?.total ?? 0
    },
  }
}

async function findRoleLinks(db: UsersDb, userIds: string[]): Promise<UserRoleLink[]> {
  if (userIds.length === 0) return []
  return db
    .select({
      userId: schema.userRoles.userId,
      roleId: schema.roles.id,
      slug: schema.roles.slug,
      name: schema.roles.name,
    })
    .from(schema.userRoles)
    .innerJoin(schema.roles, eq(schema.roles.id, schema.userRoles.roleId))
    .where(inArray(schema.userRoles.userId, userIds))
}
