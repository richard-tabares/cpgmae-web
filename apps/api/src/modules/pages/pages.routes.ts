import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createPagesController } from './pages.controller.js'
import type { PagesService } from './pages.service.js'

export function createAdminPagesRouter(
  authContextService: AuthContextService,
  service: PagesService,
): Router {
  const router = Router()
  const controller = createPagesController(service)
  const read = createRequirePermission(authContextService, 'pages:read')
  const write = createRequirePermission(authContextService, 'pages:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.get('/:id/preview', read, controller.preview)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicPagesRouter(service: PagesService): Router {
  const router = Router()
  const controller = createPagesController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
