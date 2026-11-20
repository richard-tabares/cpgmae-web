import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { eq } from 'drizzle-orm'
import type { Pool } from 'pg'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import type { Database } from '../../db/client.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createLogger } from '../../lib/logger.js'
import { createAuth } from './auth.js'

const BETTER_AUTH_SECRET = 'test-secret-with-at-least-thirty-two-characters'
const EMAIL = 'mfa-audit@example.test'
const PASSWORD = 'contraseña-segura-123'
const NEW_PASSWORD = 'contraseña-segura-456'

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: 'http://localhost:3001',
  })
}

function createTransactionDatabase(db: NodePgDatabase<typeof schema>): Database {
  return {
    db,
    pool: {} as Pool,
    checkHealth: () => Promise.resolve({ latencyMs: 1 }),
    close: () => Promise.resolve(),
  }
}

describe('auditoría de MFA y contraseña', () => {
  it('registra MFA enable/disable y cambio de contraseña', async () => {
    await withRollbackTransaction(async (db) => {
      const env = createTestEnv()
      const logger = createLogger(env, { write: () => undefined })
      const bootstrapAuth = createAuth(env, db, logger, {
        allowSignUp: true,
        useTransactions: false,
      })
      const auth = createAuth(env, db, logger, {
        allowSignUp: false,
        useTransactions: false,
      })
      const container = createContainer(env, {
        auth,
        database: createTransactionDatabase(db),
      })
      const app = createApp(container)

      const signUp = await bootstrapAuth.api.signUpEmail({
        body: { name: 'Administrador', email: EMAIL, password: PASSWORD },
      })
      const [role] = await db
        .select({ id: schema.roles.id })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'admin'))
      if (role === undefined) throw new Error('Falta el rol admin')
      await db.insert(schema.userRoles).values({ userId: signUp.user.id, roleId: role.id })

      const agent = request.agent(app)
      const signIn = await agent
        .post('/api/auth/sign-in/email')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({ email: EMAIL, password: PASSWORD })

      expect(signIn.status).toBe(200)

      const enable = await agent
        .post('/api/auth/two-factor/enable')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({ password: PASSWORD })
      expect(enable.status).toBe(200)

      const disable = await agent
        .post('/api/auth/two-factor/disable')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({ password: PASSWORD })
      expect(disable.status).toBe(200)

      const changePassword = await agent
        .post('/api/auth/change-password')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({
          currentPassword: PASSWORD,
          newPassword: NEW_PASSWORD,
          revokeOtherSessions: false,
        })
      expect(changePassword.status).toBe(200)

      const auditRows = await db
        .select({ action: schema.auditLog.action })
        .from(schema.auditLog)
        .where(eq(schema.auditLog.entityId, signUp.user.id))

      expect(auditRows.map((row) => row.action)).toEqual([
        'auth.mfa_enabled',
        'auth.mfa_disabled',
        'auth.password_changed',
      ])
      expect(JSON.stringify(auditRows)).not.toContain(PASSWORD)
      expect(JSON.stringify(auditRows)).not.toContain(NEW_PASSWORD)
    })
  })
})
