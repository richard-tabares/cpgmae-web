import { Router } from 'express'
import { createHealthController } from './health.controller.js'
import type { HealthService } from './health.service.js'
import { createReadinessController } from './readiness.controller.js'
import type { ReadinessService } from './readiness.service.js'

export function createHealthRouter(
  healthService: HealthService,
  readinessService: ReadinessService,
): Router {
  const router = Router()
  router.get('/', createHealthController(healthService))
  router.get('/ready', createReadinessController(readinessService))
  return router
}
