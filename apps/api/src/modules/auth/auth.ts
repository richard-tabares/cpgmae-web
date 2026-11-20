import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { twoFactor } from 'better-auth/plugins'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import type { Env } from '../../config/env.js'
import * as schema from '../../db/schema/index.js'
import { createAuthAuditHook } from './audit-hooks.js'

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
}

function buildAuth(
  env: Env,
  db: NodePgDatabase<typeof schema>,
  logger: Logger,
  options: CreateAuthOptions = {},
) {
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
      after: createAuthAuditHook({ db, logger }),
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
