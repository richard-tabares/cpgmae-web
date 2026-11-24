import { createHash } from 'node:crypto'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { createAuthMiddleware } from 'better-auth/api'
import { twoFactor } from 'better-auth/plugins'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import type { Env } from '../../config/env.js'
import * as schema from '../../db/schema/index.js'
import type { JobQueue } from '../../jobs/queue.js'
import { createAuthAuditHook } from './audit-hooks.js'
import { createLoginAttemptsService } from './login-attempts.js'
import {
  createLoginAttemptsAfterHook,
  createLoginAttemptsBeforeHook,
} from './login-attempts-hooks.js'
import { createPasswordStateHook } from './password-state-hooks.js'

const authSchema = {
  ...schema,
  user: schema.users,
  session: schema.sessions,
  account: schema.accounts,
  verification: schema.verifications,
  twoFactor: schema.twoFactor,
}

export type CreateAuthOptions = {
  allowSignUp?: boolean
  useTransactions?: boolean
  emailQueue?: JobQueue
}

function buildAuth(
  env: Env,
  db: NodePgDatabase<typeof schema>,
  logger: Logger,
  options: CreateAuthOptions = {},
) {
  const auditHook = createAuthAuditHook({
    db,
    logger,
    trustProxy: env.TRUST_PROXY,
    nodeEnv: env.NODE_ENV,
  })
  const loginAttempts = createLoginAttemptsService({ db, logger })
  const loginAttemptsAfterHook = createLoginAttemptsAfterHook({
    service: loginAttempts,
    trustProxy: env.TRUST_PROXY,
    nodeEnv: env.NODE_ENV,
  })
  const passwordStateHook = createPasswordStateHook({ db, logger })

  const trustedOrigins = [
    env.BETTER_AUTH_URL,
    ...env.BETTER_AUTH_TRUSTED_ORIGINS.split(',').map((origin) => origin.trim()),
  ].filter((origin) => origin.length > 0)

  return betterAuth({
    appName: 'CPGMAE',
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: authSchema,
      transaction: options.useTransactions ?? true,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: options.allowSignUp !== true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      sendResetPassword: async ({ user, url }) => {
        if (options.emailQueue === undefined) return
        try {
          await options.emailQueue.enqueueEmail({
            template: 'user.reset_password',
            to: user.email,
            dedupeKey: `reset-password:${hashValue(url)}`,
            data: { name: user.name, url, expiresInMinutes: 60 },
          })
        } catch (error) {
          logger.error({ err: error }, 'auth_reset_password_email_failed')
        }
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        if (options.emailQueue === undefined) return
        try {
          await options.emailQueue.enqueueEmail({
            template: 'user.verify_email',
            to: user.email,
            dedupeKey: `verify-email:${hashValue(url)}`,
            data: { name: user.name, url },
          })
        } catch (error) {
          logger.error({ err: error }, 'auth_verify_email_failed')
        }
      },
    },
    rateLimit: {
      enabled: false,
    },
    session: {
      expiresIn: 8 * 60 * 60,
      updateAge: 15 * 60,
    },
    plugins: [twoFactor({ issuer: 'CPGMAE' })],
    advanced: {
      cookiePrefix: 'cpgmae',
      useSecureCookies: env.NODE_ENV === 'production',
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      },
      database: {
        generateId: false,
      },
    },
    trustedOrigins: [...new Set(trustedOrigins)],
    hooks: {
      before: createLoginAttemptsBeforeHook({
        service: loginAttempts,
        windowMs: env.SECURITY_LOGIN_RATE_LIMIT_WINDOW_MS,
        max: env.SECURITY_LOGIN_RATE_LIMIT_MAX,
        trustProxy: env.TRUST_PROXY,
        nodeEnv: env.NODE_ENV,
        logger,
      }),
      after: createAuthMiddleware(async (ctx) => {
        await passwordStateHook(ctx)
        await auditHook(ctx)
        await loginAttemptsAfterHook(ctx)
      }),
    },
  })
}

export type Auth = ReturnType<typeof buildAuth>

export function createAuth(
  env: Env,
  db: NodePgDatabase<typeof schema>,
  logger: Logger,
  options: CreateAuthOptions = {},
): Auth {
  return buildAuth(env, db, logger, options)
}

function hashValue(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}
