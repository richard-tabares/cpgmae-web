import { eq } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import * as schema from '../../db/schema/index.js'
import type { Auth } from './auth.js'
import type { AuditService } from './audit.js'

export type BootstrapAdminInput = {
  email: string
  name: string
  password?: string
}

export type BootstrapAdminDependencies = {
  auth: Auth
  db: NodePgDatabase<typeof schema>
  audit: AuditService
  logger: Logger
}

export type BootstrapAdminResult = {
  userId: string
  created: boolean
  roleAssigned: boolean
}

export async function bootstrapAdmin(
  input: BootstrapAdminInput,
  { auth, db, audit, logger }: BootstrapAdminDependencies,
): Promise<BootstrapAdminResult> {
  const email = input.email.trim().toLowerCase()
  const name = input.name.trim()

  if (name.length === 0) throw new Error('BOOTSTRAP_ADMIN_NAME no puede estar vacío.')

  const [role] = await db
    .select({ id: schema.roles.id })
    .from(schema.roles)
    .where(eq(schema.roles.slug, 'admin'))
    .limit(1)

  if (role === undefined) {
    throw new Error('No existe el rol admin. Ejecuta primero el seed de roles y permisos.')
  }

  let [user] = await db
    .select({ id: schema.users.id, emailVerified: schema.users.emailVerified })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)
  let created = false

  if (user === undefined) {
    const password = input.password
    if (password === undefined || password.length < 12 || password.length > 128) {
      throw new Error('BOOTSTRAP_ADMIN_PASSWORD debe tener entre 12 y 128 caracteres.')
    }

    const signUp = await auth.api.signUpEmail({
      body: { name, email, password },
    })

    user = { id: signUp.user.id, emailVerified: signUp.user.emailVerified }
    created = true

    await db.delete(schema.sessions).where(eq(schema.sessions.userId, user.id))
    await db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, user.id))
  } else if (!user.emailVerified) {
    await db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, user.id))
  }

  const assigned = await db
    .insert(schema.userRoles)
    .values({ userId: user.id, roleId: role.id })
    .onConflictDoNothing()
    .returning({ userId: schema.userRoles.userId })

  const roleAssigned = assigned.length > 0

  if (created) {
    await audit.record({
      action: 'auth.bootstrap_admin',
      entityType: 'users',
      entityId: user.id,
      after: { email, role: 'admin' },
      requestId: 'bootstrap-admin',
    })
  }

  if (roleAssigned) {
    await audit.record({
      action: 'rbac.role_assigned',
      entityType: 'users',
      entityId: user.id,
      after: { role: 'admin' },
      requestId: 'bootstrap-admin',
    })
  }

  logger.info({ email, created, roleAssigned }, 'bootstrap_admin_completed')

  return { userId: user.id, created, roleAssigned }
}
