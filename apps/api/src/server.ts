import pino from 'pino'
import { createApp } from './app.js'
import { loadEnvFile } from './config/env-file.js'
import { loadEnv } from './config/env.js'
import type { Env } from './config/env.js'
import { createContainer } from './container.js'
import { ensureUploadDir } from './storage/upload-dir.js'

function loadValidatedEnv(): Env {
  try {
    loadEnvFile()
    return loadEnv()
  } catch (error) {
    pino({ level: 'fatal' }).fatal({ err: error }, 'api_config_invalid')
    process.exit(1)
  }
}

const env = loadValidatedEnv()

try {
  await ensureUploadDir(env.UPLOAD_DIR)
} catch (error) {
  pino({ level: 'fatal' }).fatal({ err: error }, 'api_storage_invalid')
  process.exit(1)
}

const container = createContainer(env)
const app = createApp(container)
const server = app.listen(env.PORT, () => {
  container.logger.info({ port: env.PORT }, 'api_started')
})

server.on('error', (error) => {
  container.logger.fatal({ err: error }, 'api_listen_failed')
  process.exit(1)
})

let shuttingDown = false

async function finalizeShutdown(error?: Error): Promise<void> {
  if (error) {
    container.logger.error({ err: error }, 'api_shutdown_failed')
    process.exit(1)
  }

  try {
    await container.close()
  } catch (closeError) {
    container.logger.error({ err: closeError }, 'database_shutdown_failed')
    process.exit(1)
  }

  container.logger.info('api_shutdown_completed')
  process.exit(0)
}

function shutdown(signal: 'SIGINT' | 'SIGTERM'): void {
  if (shuttingDown) return
  shuttingDown = true
  container.logger.info({ signal }, 'api_shutdown_started')

  const timer = setTimeout(() => {
    container.logger.error('api_shutdown_timeout')
    process.exit(1)
  }, 10_000)
  timer.unref()

  server.close((error) => {
    clearTimeout(timer)
    void finalizeShutdown(error)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('unhandledRejection', (reason) => {
  container.logger.fatal({ err: reason }, 'unhandled_rejection')
  process.exit(1)
})
process.on('uncaughtException', (error) => {
  container.logger.fatal({ err: error }, 'uncaught_exception')
  process.exit(1)
})
