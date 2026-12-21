import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createDirectoriesController } from './directories.controller.js'
import type { DirectoriesService } from './directories.service.js'

export function createAdminDirectoriesRouter(
  authContextService: AuthContextService,
  service: DirectoriesService,
): Router {
  const router = Router()
  const controller = createDirectoriesController(service)
  const read = createRequirePermission(authContextService, 'directories:read')
  const write = createRequirePermission(authContextService, 'directories:write')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.put('/order', write, controller.reorder)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)

  return router
}

export function createPublicDirectoriesRouter(service: DirectoriesService): Router {
  const router = Router()
  const controller = createDirectoriesController(service)

  router.get('/', controller.listPublic)

  return router
}
