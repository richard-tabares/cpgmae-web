import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createEventsController } from './events.controller.js'
import type { EventsService } from './events.service.js'

export function createAdminEventsRouter(
  authContextService: AuthContextService,
  service: EventsService,
): Router {
  const router = Router()
  const controller = createEventsController(service)
  const read = createRequirePermission(authContextService, 'events:read')
  const write = createRequirePermission(authContextService, 'events:write')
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

export function createPublicEventsRouter(service: EventsService): Router {
  const router = Router()
  const controller = createEventsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
