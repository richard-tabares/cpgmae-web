import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import * as schema from '../../db/schema/index.js'

export type LoginAttemptInput = {
  email: string
  userId?: string | null
  ipAddress: string | null
  userAgent: string | null
  successful: boolean
}

export type LoginLockoutInput = {
  email: string
  ipAddress: string | null
  windowMs: number
  max: number
}

export type LoginAttemptsService = {
  record: (attempt: LoginAttemptInput) => Promise<void>
  getLockout: (input: LoginLockoutInput) => Promise<{
    locked: boolean
    retryAfterSeconds: number
  }>
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 320)
}

function truncate(value: string | null | undefined, max: number): string | null {
  if (value === undefined || value === null) return null
  return value.slice(0, max)
}

export function createLoginAttemptsService({
  db,
  logger,
  now = () => new Date(),
}: {
  db: NodePgDatabase<typeof schema>
  logger: Logger
  now?: () => Date
}): LoginAttemptsService {
  return {
    record: async (attempt) => {
      try {
        await db.insert(schema.loginAttempts).values({
          email: normalizeLoginEmail(attempt.email),
          userId: attempt.userId ?? null,
          ipAddress: truncate(attempt.ipAddress, 45),
          userAgent: truncate(attempt.userAgent, 512),
          successful: attempt.successful,
        })
      } catch (error) {
        logger.error({ err: error }, 'login_attempt_record_failed')
      }
    },
    getLockout: async (input) => {
      const email = normalizeLoginEmail(input.email)
      const windowStart = new Date(now().getTime() - input.windowMs)
      const ipCondition =
        input.ipAddress === null
          ? isNull(schema.loginAttempts.ipAddress)
          : eq(schema.loginAttempts.ipAddress, input.ipAddress)

      const [lastSuccess] = await db
        .select({ createdAt: schema.loginAttempts.createdAt })
        .from(schema.loginAttempts)
        .where(
          and(
            eq(schema.loginAttempts.email, email),
            ipCondition,
            eq(schema.loginAttempts.successful, true),
            gt(schema.loginAttempts.createdAt, windowStart),
          ),
        )
        .orderBy(desc(schema.loginAttempts.createdAt))
        .limit(1)

      const failures = await db
        .select({ id: schema.loginAttempts.id })
        .from(schema.loginAttempts)
        .where(
          and(
            eq(schema.loginAttempts.email, email),
            ipCondition,
            eq(schema.loginAttempts.successful, false),
            gt(schema.loginAttempts.createdAt, windowStart),
            ...(lastSuccess === undefined
              ? []
              : [gt(schema.loginAttempts.createdAt, lastSuccess.createdAt)]),
          ),
        )
        .limit(input.max)

      return {
        locked: failures.length >= input.max,
        retryAfterSeconds: Math.max(1, Math.ceil(input.windowMs / 1_000)),
      }
    },
  }
}
