import pino from 'pino'
import { loadEnvFile } from './config/env-file.js'
import { loadEnv } from './config/env.js'
import type { Env } from './config/env.js'
import { createEmailService } from './core/email/email-service.js'
import { createDatabase } from './db/client.js'
import { createLogger } from './lib/logger.js'
import { startWorker } from './jobs/worker.js'

function loadValidatedEnv(): Env {
  try {
    loadEnvFile()
    return loadEnv()
  } catch (error) {
    pino({ level: 'fatal' }).fatal({ err: error }, 'worker_config_invalid')
    process.exit(1)
  }
}

const env = loadValidatedEnv()
const logger = createLogger(env)
const database = createDatabase(env.DATABASE_URL, { logger })
const emailService = createEmailService({ env, db: database.db, logger })
const worker = await startWorker({ env, logger, db: database.db, emailService })

let shuttingDown = false

async function shutdown(signal: 'SIGINT' | 'SIGTERM'): Promise<void> {
  if (shuttingDown) return
  shuttingDown = true
  logger.info({ signal }, 'worker_shutdown_started')

  try {
    await worker.stop()
    await database.close()
  } catch (error) {
    logger.error({ err: error }, 'worker_shutdown_failed')
    process.exit(1)
  }

  logger.info('worker_shutdown_completed')
  process.exit(0)
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'unhandled_rejection')
  process.exit(1)
})
process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'uncaught_exception')
  process.exit(1)
})
