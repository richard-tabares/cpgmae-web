import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createFaqsController } from './faqs.controller.js'
import type { FaqsService } from './faqs.service.js'

export function createAdminFaqsRouter(
  authContextService: AuthContextService,
  service: FaqsService,
): Router {
  const router = Router()
  const controller = createFaqsController(service)
  const read = createRequirePermission(authContextService, 'faqs:read')
  const write = createRequirePermission(authContextService, 'faqs:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.put('/order', write, controller.reorder)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicFaqsRouter(service: FaqsService): Router {
  const router = Router()
  const controller = createFaqsController(service)

  router.get('/', controller.listPublic)

  return router
}
