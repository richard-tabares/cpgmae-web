import { Router } from 'express'
import type { Container } from '../container.js'
import { createHealthRouter } from '../modules/health/health.routes.js'

export function createApiRouter(container: Container): Router {
  const router = Router()
  router.use('/health', createHealthRouter(container.healthService))
  return router
}
