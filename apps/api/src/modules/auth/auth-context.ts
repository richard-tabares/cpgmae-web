import { eq } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Request } from 'express'
import { fromNodeHeaders } from 'better-auth/node'
import * as schema from '../../db/schema/index.js'
import type { Auth } from './auth.js'
import { isMfaRequired } from './authorization.js'

export type AuthContext = {
  user: {
    id: string
    name: string
    email: string
    emailVerified: boolean
    image: string | null
    twoFactorEnabled: boolean
  }
  session: {
    id: string
    createdAt: Date
    expiresAt: Date
  }
  roles: string[]
  permissions: string[]
  mfaRequired: boolean
  mustChangePassword: boolean
}

export type AuthContextService = {
  fromHeaders: (headers: Headers) => Promise<AuthContext | null>
  fromRequest: (request: Request) => Promise<AuthContext | null>
}

export type CreateAuthContextServiceOptions = {
  auth: Auth
  db: NodePgDatabase<typeof schema>
}

export function createAuthContextService({
  auth,
  db,
}: CreateAuthContextServiceOptions): AuthContextService {
  async function fromHeaders(headers: Headers): Promise<AuthContext | null> {
    const session = await auth.api.getSession({ headers })
    if (session === null) return null

    const userId = session.user.id
    const [userRow, roleRows, permissionRows] = await Promise.all([
      db
        .select({
          isActive: schema.users.isActive,
          mustChangePassword: schema.users.mustChangePassword,
          deletedAt: schema.users.deletedAt,
        })
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1),
      db
        .selectDistinct({ role: schema.roles.slug })
        .from(schema.userRoles)
        .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
        .where(eq(schema.userRoles.userId, userId))
        .orderBy(schema.roles.slug),
      db
        .selectDistinct({ permission: schema.permissions.key })
        .from(schema.userRoles)
        .innerJoin(
          schema.rolePermissions,
          eq(schema.userRoles.roleId, schema.rolePermissions.roleId),
        )
        .innerJoin(
          schema.permissions,
          eq(schema.rolePermissions.permissionId, schema.permissions.id),
        )
        .where(eq(schema.userRoles.userId, userId))
        .orderBy(schema.permissions.key),
    ])

    const account = userRow[0]
    if (account === undefined || !account.isActive || account.deletedAt != null) return null

    const roles = roleRows.map((row) => row.role)
    const twoFactorEnabled = Boolean(
      (session.user as { twoFactorEnabled?: boolean }).twoFactorEnabled,
    )

    return {
      user: {
        id: userId,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified,
        image: session.user.image ?? null,
        twoFactorEnabled,
      },
      session: {
        id: session.session.id,
        createdAt: session.session.createdAt,
        expiresAt: session.session.expiresAt,
      },
      roles,
      permissions: permissionRows.map((row) => row.permission),
      mfaRequired: isMfaRequired(roles, twoFactorEnabled),
      mustChangePassword: account.mustChangePassword,
    }
  }

  return {
    fromHeaders,
    fromRequest: (request) => fromHeaders(fromNodeHeaders(request.headers)),
  }
}
