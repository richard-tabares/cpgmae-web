import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import type { PgBoss } from 'pg-boss'
import type { Env } from '../config/env.js'
import type { EmailService } from '../core/email/email-service.js'
import type * as schema from '../db/schema/index.js'
import { createBoss, scheduleJobs, startBoss } from './boss.js'
import {
  createEmailDeliveriesCleanupHandler,
  createLoginAttemptsCleanupHandler,
  createSessionCleanupHandler,
} from './handlers/cleanup.js'
import { createContentRevalidateHandler } from './handlers/content-revalidate.js'
import { createEmailSendHandler } from './handlers/email-send.js'
import { createPqrsdDueCheckHandler, type EmailEnqueuer } from './handlers/pqrsd-due-check.js'
import { QUEUES } from './queues.js'
import type { EmailJobPayload } from './schemas.js'

export type Worker = {
  boss: PgBoss
  stop: () => Promise<void>
}

export async function startWorker({
  env,
  logger,
  db,
  emailService,
}: {
  env: Env
  logger: Logger
  db: NodePgDatabase<typeof schema>
  emailService: EmailService
}): Promise<Worker> {
  const boss = createBoss(env, logger)
  await startBoss(boss)
  await scheduleJobs(boss)

  const enqueueEmail: EmailEnqueuer = async (payload: EmailJobPayload) => {
    await boss.send(QUEUES.emailSend, payload, { singletonKey: payload.dedupeKey })
  }

  await boss.work(QUEUES.emailSend, createEmailSendHandler(emailService))
  await boss.work(QUEUES.contentRevalidate, createContentRevalidateHandler({ env, logger }))
  await boss.work(
    QUEUES.pqrsdDueCheck,
    createPqrsdDueCheckHandler({ env, db, logger, enqueueEmail }),
  )
  await boss.work(QUEUES.sessionCleanup, createSessionCleanupHandler({ db, logger }))
  await boss.work(QUEUES.loginAttemptsCleanup, createLoginAttemptsCleanupHandler({ db, logger }))
  await boss.work(
    QUEUES.emailDeliveriesCleanup,
    createEmailDeliveriesCleanupHandler({ db, logger }),
  )

  logger.info('worker_started')

  return {
    boss,
    stop: async () => {
      await boss.stop({ graceful: true })
      logger.info('worker_stopped')
    },
  }
}
