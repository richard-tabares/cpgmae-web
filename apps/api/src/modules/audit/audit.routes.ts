import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createAuditController } from './audit.controller.js'
import type { createAuditViewerService } from './audit.service.js'

export function createAuditRouter(
  authContextService: AuthContextService,
  service: ReturnType<typeof createAuditViewerService>,
): Router {
  const router = Router()
  const controller = createAuditController(service)
  const read = createRequirePermission(authContextService, 'audit:read')

  router.get('/', read, controller.list)
  router.get('/:id', read, controller.get)

  return router
}
