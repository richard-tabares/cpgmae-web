import type { Logger } from 'pino'
import type { Env } from './config/env.js'
import { createLogger } from './lib/logger.js'
import { createHealthService } from './modules/health/health.service.js'
import type { HealthService } from './modules/health/health.service.js'

export type Container = {
  env: Env
  logger: Logger
  healthService: HealthService
}

export function createContainer(env: Env): Container {
  return {
    env,
    logger: createLogger(env),
    healthService: createHealthService({
      version: env.APP_VERSION,
      startedAt: new Date(),
    }),
  }
}
