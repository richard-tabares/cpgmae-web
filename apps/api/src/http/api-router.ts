import { Router } from 'express'
import type { Container } from '../container.js'
import { createAuthRouter } from '../modules/auth/auth.routes.js'
import { createHealthRouter } from '../modules/health/health.routes.js'

export function createApiRouter(container: Container): Router {
  const router = Router()
  router.use('/health', createHealthRouter(container.healthService, container.readinessService))
  router.use('/v1/auth', createAuthRouter(container.authContextService))
  return router
}
