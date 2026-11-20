import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { loadEnv } from '../../config/env.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createLogger } from '../../lib/logger.js'
import { createAuditService } from './audit.js'
import { createAuth } from './auth.js'
import { bootstrapAdmin } from './bootstrap-admin.js'

const PASSWORD = 'contraseña-segura-123'

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
  })
}

function createDependencies(db: NodePgDatabase<typeof schema>) {
  const env = createTestEnv()
  const logger = createLogger(env, { write: () => undefined })
  const auth = createAuth(env, db, logger, { allowSignUp: true, useTransactions: false })
  const audit = createAuditService({ db, logger })
  return { auth, audit, logger }
}

describe('bootstrapAdmin', () => {
  it('crea el administrador, asigna el rol y audita sin secretos', async () => {
    await withRollbackTransaction(async (db) => {
      const { auth, audit, logger } = createDependencies(db)

      const result = await bootstrapAdmin(
        { email: 'bootstrap@example.test', name: 'Administrador', password: PASSWORD },
        { auth, db, audit, logger },
      )

      expect(result).toMatchObject({ created: true, roleAssigned: true })

      const [user] = await db
        .select({ id: schema.users.id, emailVerified: schema.users.emailVerified })
        .from(schema.users)
        .where(eq(schema.users.id, result.userId))
      expect(user).toEqual({ id: result.userId, emailVerified: true })

      const [role] = await db
        .select({ slug: schema.roles.slug })
        .from(schema.userRoles)
        .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
        .where(eq(schema.userRoles.userId, result.userId))
      expect(role).toEqual({ slug: 'admin' })

      const sessions = await db
        .select({ id: schema.sessions.id })
        .from(schema.sessions)
        .where(eq(schema.sessions.userId, result.userId))
      expect(sessions).toEqual([])

      const auditRows = await db
        .select({ action: schema.auditLog.action, after: schema.auditLog.after })
        .from(schema.auditLog)
        .where(eq(schema.auditLog.entityId, result.userId))

      expect(auditRows.map((row) => row.action)).toEqual([
        'auth.bootstrap_admin',
        'rbac.role_assigned',
      ])
      expect(JSON.stringify(auditRows)).not.toContain(PASSWORD)
    })
  })

  it('es idempotente si el administrador ya existe', async () => {
    await withRollbackTransaction(async (db) => {
      const { auth, audit, logger } = createDependencies(db)

      const first = await bootstrapAdmin(
        { email: 'bootstrap@example.test', name: 'Administrador', password: PASSWORD },
        { auth, db, audit, logger },
      )
      const second = await bootstrapAdmin(
        { email: 'bootstrap@example.test', name: 'Administrador' },
        { auth, db, audit, logger },
      )

      expect(second).toEqual({ userId: first.userId, created: false, roleAssigned: false })

      const roleRows = await db
        .select({ roleId: schema.userRoles.roleId })
        .from(schema.userRoles)
        .where(eq(schema.userRoles.userId, first.userId))
      expect(roleRows).toHaveLength(1)
    })
  })
})
