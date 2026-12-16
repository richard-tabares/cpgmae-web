import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createRedirectsController } from './redirects.controller.js'
import type { RedirectsService } from './redirects.service.js'

export function createAdminRedirectsRouter(
  authContextService: AuthContextService,
  service: RedirectsService,
): Router {
  const router = Router()
  const controller = createRedirectsController(service)
  const read = createRequirePermission(authContextService, 'redirects:read')
  const write = createRequirePermission(authContextService, 'redirects:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicRedirectsRouter(service: RedirectsService): Router {
  const router = Router()
  const controller = createRedirectsController(service)

  router.get('/resolve', controller.resolve)

  return router
}
