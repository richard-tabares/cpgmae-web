import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createReportsController } from './reports.controller.js'
import type { ReportsService } from './reports.service.js'

export function createAdminReportsRouter(
  authContextService: AuthContextService,
  service: ReportsService,
): Router {
  const router = Router()
  const controller = createReportsController(service)
  const read = createRequirePermission(authContextService, 'reports:read')
  const write = createRequirePermission(authContextService, 'reports:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicReportsRouter(service: ReportsService): Router {
  const router = Router()
  const controller = createReportsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
