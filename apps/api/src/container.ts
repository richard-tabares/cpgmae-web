import type { Logger } from 'pino'
import type { Env } from './config/env.js'
import type { Database } from './db/client.js'
import { createDatabase } from './db/client.js'
import { createLogger } from './lib/logger.js'
import { createAuth } from './modules/auth/auth.js'
import type { Auth } from './modules/auth/auth.js'
import { createAuthContextService } from './modules/auth/auth-context.js'
import type { AuthContextService } from './modules/auth/auth-context.js'
import { createHealthService } from './modules/health/health.service.js'
import type { HealthService } from './modules/health/health.service.js'
import { createReadinessService } from './modules/health/readiness.service.js'
import type { ReadinessService } from './modules/health/readiness.service.js'
import { resolveUploadDir } from './storage/upload-dir.js'

export type Container = {
  env: Env
  logger: Logger
  database: Database
  uploadDir: string
  auth: Auth
  authContextService: AuthContextService
  healthService: HealthService
  readinessService: ReadinessService
  close: () => Promise<void>
}

export type ContainerDependencies = {
  database?: Database
  auth?: Auth
  authContextService?: AuthContextService
}

export function createContainer(env: Env, dependencies: ContainerDependencies = {}): Container {
  const logger = createLogger(env)
  const uploadDir = resolveUploadDir(env.UPLOAD_DIR)
  const database = dependencies.database ?? createDatabase(env.DATABASE_URL, { logger })
  const auth = dependencies.auth ?? createAuth(env, database.db, logger)
  const authContextService =
    dependencies.authContextService ?? createAuthContextService({ auth, db: database.db })
  const healthService = createHealthService({
    version: env.APP_VERSION,
    startedAt: new Date(),
  })
  const readinessService = createReadinessService({
    version: env.APP_VERSION,
    database,
  })

  return {
    env,
    logger,
    database,
    uploadDir,
    auth,
    authContextService,
    healthService,
    readinessService,
    close: async () => {
      await database.close()
    },
  }
}
