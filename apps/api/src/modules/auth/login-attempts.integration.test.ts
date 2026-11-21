import { eq } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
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
const PASSWORD = 'contraseña-segura-123'

function createTestEnv(overrides: NodeJS.ProcessEnv = {}) {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: 'http://localhost:3001',
    BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
    ...overrides,
  })
}

function transactionDatabase(db: NodePgDatabase<typeof schema>): Database {
  return {
    db,
    pool: {} as Pool,
    checkHealth: () => Promise.resolve({ latencyMs: 1 }),
    close: () => Promise.resolve(),
  }
}

function createTestApp(db: NodePgDatabase<typeof schema>, envOverrides: NodeJS.ProcessEnv = {}) {
  const env = createTestEnv(envOverrides)
  const logger = createLogger(env, { write: () => undefined })
  const auth = createAuth(env, db, logger, { allowSignUp: false, useTransactions: false })
  const container = createContainer(env, {
    auth,
    database: transactionDatabase(db),
  })
  return { app: createApp(container), env, logger }
}

async function createUser(
  db: NodePgDatabase<typeof schema>,
  env: ReturnType<typeof createTestEnv>,
  logger: ReturnType<typeof createLogger>,
  email: string,
) {
  const bootstrap = createAuth(env, db, logger, { allowSignUp: true, useTransactions: false })
  return bootstrap.api.signUpEmail({
    body: { name: 'Usuario de prueba', email, password: PASSWORD },
  })
}

function signIn(
  app: ReturnType<typeof createApp>,
  email: string,
  password = PASSWORD,
  ipAddress?: string,
) {
  const agent = request.agent(app)
  const call = agent
    .post('/api/auth/sign-in/email')
    .set('Origin', 'http://localhost:3001')
    .send({ email, password })
  return ipAddress === undefined ? call : call.set('x-forwarded-for', ipAddress)
}

describe('intentos de inicio de sesión', () => {
  it('bloquea el sexto fallo del mismo correo e IP y registra sin secretos', async () => {
    await withRollbackTransaction(async (db) => {
      const { app, env, logger } = createTestApp(db)
      const email = 'lockout@example.test'
      await createUser(db, env, logger, email)

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await signIn(app, email, 'contraseña-incorrecta')
        expect(response.status).toBe(401)
      }

      const blocked = await signIn(app, email, 'contraseña-incorrecta')
      expect(blocked.status).toBe(429)
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0)

      const rows = await db
        .select()
        .from(schema.loginAttempts)
        .where(eq(schema.loginAttempts.email, email))
      expect(rows).toHaveLength(5)
      expect(rows.every((row) => !row.successful)).toBe(true)
      expect(rows.every((row) => row.ipAddress === '127.0.0.1')).toBe(true)
      expect(JSON.stringify(rows)).not.toContain(PASSWORD)
      expect(JSON.stringify(rows)).not.toContain('contraseña-incorrecta')
    })
  })

  it('un login exitoso reinicia el contador', async () => {
    await withRollbackTransaction(async (db) => {
      const { app, env, logger } = createTestApp(db)
      const email = 'reset@example.test'
      const user = await createUser(db, env, logger, email)

      for (let attempt = 0; attempt < 4; attempt += 1) {
        await signIn(app, email, 'contraseña-incorrecta')
      }

      const success = await signIn(app, email)
      expect(success.status).toBe(200)

      const afterSuccess = await signIn(app, email, 'contraseña-incorrecta')
      expect(afterSuccess.status).toBe(401)

      const rows = await db
        .select()
        .from(schema.loginAttempts)
        .where(eq(schema.loginAttempts.email, email))
      expect(rows.filter((row) => row.successful)).toHaveLength(1)
      expect(rows.find((row) => row.successful)?.userId).toBe(user.user.id)
    })
  })

  it('evalúa correos e IP de forma independiente', async () => {
    await withRollbackTransaction(async (db) => {
      const { app, env, logger } = createTestApp(db, { TRUST_PROXY: 'true' })
      const first = 'first-lock@example.test'
      const second = 'second-lock@example.test'
      await createUser(db, env, logger, first)
      await createUser(db, env, logger, second)

      for (let attempt = 0; attempt < 5; attempt += 1) {
        await signIn(app, first, 'contraseña-incorrecta', '203.0.113.10')
      }

      expect((await signIn(app, first, 'contraseña-incorrecta', '203.0.113.10')).status).toBe(429)
      expect((await signIn(app, second, 'contraseña-incorrecta', '203.0.113.10')).status).toBe(401)
      expect((await signIn(app, first, 'contraseña-incorrecta', '203.0.113.11')).status).toBe(401)
    })
  })
})
