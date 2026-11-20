import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { eq } from 'drizzle-orm'
import type { Pool } from 'pg'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { authMeResponseSchema } from '@cpgmae/contracts/auth'
import { errorResponseSchema } from '@cpgmae/contracts/common'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import type { Database } from '../../db/client.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createLogger } from '../../lib/logger.js'
import { createAuth } from './auth.js'

const BETTER_AUTH_SECRET = 'test-secret-with-at-least-thirty-two-characters'
const ADMIN_EMAIL = 'integration-admin@example.test'
const ADMIN_PASSWORD = 'contraseña-segura-123'

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: 'http://localhost:3001',
    BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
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

function createTestApp(db: NodePgDatabase<typeof schema>) {
  const env = createTestEnv()
  const logger = createLogger(env, { write: () => undefined })
  const auth = createAuth(env, db, logger, { allowSignUp: false, useTransactions: false })
  const container = createContainer(env, {
    auth,
    database: createTransactionDatabase(db),
  })

  return { app: createApp(container), auth, env, logger }
}

function createBootstrapAuth(
  db: NodePgDatabase<typeof schema>,
  env: ReturnType<typeof createTestEnv>,
  logger: ReturnType<typeof createLogger>,
) {
  return createAuth(env, db, logger, { allowSignUp: true, useTransactions: false })
}

async function assignAdminRole(db: NodePgDatabase<typeof schema>, userId: string) {
  const [role] = await db
    .select({ id: schema.roles.id })
    .from(schema.roles)
    .where(eq(schema.roles.slug, 'admin'))

  if (role === undefined) throw new Error('Falta el rol admin')
  await db.insert(schema.userRoles).values({ userId, roleId: role.id })
}

describe('autenticación con Better Auth', () => {
  it('responde /api/auth/ok', async () => {
    await withRollbackTransaction(async (db) => {
      const { app } = createTestApp(db)
      const response = await request(app).get('/api/auth/ok')

      expect(response.status).toBe(200)
    })
  })

  it('rechaza /api/v1/auth/me sin sesión', async () => {
    await withRollbackTransaction(async (db) => {
      const { app } = createTestApp(db)
      const response = await request(app).get('/api/v1/auth/me')

      expect(response.status).toBe(401)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('UNAUTHORIZED')
    })
  })

  it('rechaza el registro público', async () => {
    await withRollbackTransaction(async (db) => {
      const { app } = createTestApp(db)
      const response = await request(app).post('/api/auth/sign-up/email').send({
        name: 'Visitante',
        email: 'visitante@example.test',
        password: ADMIN_PASSWORD,
      })

      expect(response.status).not.toBe(200)
      expect(JSON.stringify(response.body)).toContain('EMAIL_PASSWORD_SIGN_UP_DISABLED')
    })
  })

  it('inicia sesión y devuelve el contexto de administrador', async () => {
    await withRollbackTransaction(async (db) => {
      const { app, env, logger } = createTestApp(db)
      const bootstrapAuth = createBootstrapAuth(db, env, logger)
      const signUp = await bootstrapAuth.api.signUpEmail({
        body: { name: 'Administrador', email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      })
      await assignAdminRole(db, signUp.user.id)

      const agent = request.agent(app)
      const signIn = await agent
        .post('/api/auth/sign-in/email')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })

      expect(signIn.status).toBe(200)
      const setCookie = signIn.headers['set-cookie']
      const cookieHeader = Array.isArray(setCookie) ? setCookie.join(';') : String(setCookie)
      expect(cookieHeader).toContain('HttpOnly')
      expect(cookieHeader).toContain('SameSite=Lax')
      expect(cookieHeader).toContain('Path=/')

      const response = await agent.get('/api/v1/auth/me')
      const parsed = authMeResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(parsed.data.user.email).toBe(ADMIN_EMAIL)
      expect(parsed.data.roles).toEqual(['admin'])
      expect(parsed.data.permissions).toEqual(['system:all'])
      expect(parsed.data.mfaRequired).toBe(true)
      expect(JSON.stringify(response.body)).not.toContain('session_token')
    })
  })

  it('rechaza una sesión con más de 7 días', async () => {
    await withRollbackTransaction(async (db) => {
      const { app, env, logger } = createTestApp(db)
      const bootstrapAuth = createBootstrapAuth(db, env, logger)
      const signUp = await bootstrapAuth.api.signUpEmail({
        body: { name: 'Administrador', email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      })
      await assignAdminRole(db, signUp.user.id)

      const agent = request.agent(app)
      await agent
        .post('/api/auth/sign-in/email')
        .set('Origin', env.BETTER_AUTH_URL)
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })

      await db
        .update(schema.sessions)
        .set({ createdAt: new Date('2026-01-01T00:00:00.000Z') })
        .where(eq(schema.sessions.userId, signUp.user.id))

      const response = await agent.get('/api/v1/auth/me')

      expect(response.status).toBe(401)
      const parsedError = errorResponseSchema.parse(response.body)
      expect(parsedError.error.code).toBe('UNAUTHORIZED')
      expect(parsedError.error.details).toEqual({ reason: 'session_expired' })
    })
  })
})
