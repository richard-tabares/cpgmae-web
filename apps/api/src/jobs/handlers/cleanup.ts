import { lt } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import * as schema from '../../db/schema/index.js'

type CleanupOptions = {
  db: NodePgDatabase<typeof schema>
  logger: Logger
}

export function createSessionCleanupHandler({ db, logger }: CleanupOptions) {
  return async (): Promise<void> => {
    const rows = await db
      .delete(schema.sessions)
      .where(lt(schema.sessions.expiresAt, new Date()))
      .returning({ id: schema.sessions.id })
    logger.info({ count: rows.length }, 'session_cleanup_completed')
  }
}

export function createLoginAttemptsCleanupHandler({ db, logger }: CleanupOptions) {
  return async (): Promise<void> => {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    const rows = await db
      .delete(schema.loginAttempts)
      .where(lt(schema.loginAttempts.createdAt, cutoff))
      .returning({ id: schema.loginAttempts.id })
    logger.info({ count: rows.length }, 'login_attempts_cleanup_completed')
  }
}

export function createEmailDeliveriesCleanupHandler({ db, logger }: CleanupOptions) {
  return async (): Promise<void> => {
    const cutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    const rows = await db
      .delete(schema.emailDeliveries)
      .where(lt(schema.emailDeliveries.createdAt, cutoff))
      .returning({ id: schema.emailDeliveries.id })
    logger.info({ count: rows.length }, 'email_deliveries_cleanup_completed')
  }
}
