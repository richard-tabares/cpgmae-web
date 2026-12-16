import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createPlansController } from './plans.controller.js'
import type { PlansService } from './plans.service.js'

export function createAdminPlansRouter(
  authContextService: AuthContextService,
  service: PlansService,
): Router {
  const router = Router()
  const controller = createPlansController(service)
  const read = createRequirePermission(authContextService, 'plans:read')
  const write = createRequirePermission(authContextService, 'plans:write')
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

export function createPublicPlansRouter(service: PlansService): Router {
  const router = Router()
  const controller = createPlansController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
