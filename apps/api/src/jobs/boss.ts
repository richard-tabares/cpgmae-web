import type { Logger } from 'pino'
import { PgBoss } from 'pg-boss'
import type { Env } from '../config/env.js'
import { QUEUES } from './queues.js'

const RETRYABLE_QUEUE = {
  retryLimit: 3,
  retryDelay: 60,
  retryBackoff: true,
  deleteAfterSeconds: 604800,
}

const MAINTENANCE_QUEUE = {
  retryLimit: 1,
  retryDelay: 300,
  deleteAfterSeconds: 604800,
}

export function createBoss(env: Env, logger: Logger): PgBoss {
  const boss = new PgBoss({
    connectionString: env.DATABASE_URL,
    schema: 'pgboss',
    application_name: 'cpgmae-worker',
  })

  boss.on('error', (error) => {
    logger.error({ err: error }, 'pg_boss_error')
  })

  return boss
}

export async function startBoss(boss: PgBoss): Promise<void> {
  await boss.start()

  await Promise.all([
    boss.createQueue(QUEUES.emailSend, RETRYABLE_QUEUE),
    boss.createQueue(QUEUES.contentRevalidate, RETRYABLE_QUEUE),
    boss.createQueue(QUEUES.pqrsdDueCheck, MAINTENANCE_QUEUE),
    boss.createQueue(QUEUES.sessionCleanup, MAINTENANCE_QUEUE),
    boss.createQueue(QUEUES.loginAttemptsCleanup, MAINTENANCE_QUEUE),
    boss.createQueue(QUEUES.emailDeliveriesCleanup, MAINTENANCE_QUEUE),
  ])
}

export async function scheduleJobs(boss: PgBoss): Promise<void> {
  const options = { tz: 'America/Bogota', key: 'daily' } as const

  await boss.schedule(QUEUES.pqrsdDueCheck, '0 6 * * *', null, options)
  await boss.schedule(QUEUES.sessionCleanup, '0 3 * * *', null, options)
  await boss.schedule(QUEUES.loginAttemptsCleanup, '15 3 * * *', null, options)
  await boss.schedule(QUEUES.emailDeliveriesCleanup, '30 3 * * *', null, options)
}
