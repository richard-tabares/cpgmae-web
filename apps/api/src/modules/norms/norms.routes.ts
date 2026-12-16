import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createNormsController } from './norms.controller.js'
import type { NormsService } from './norms.service.js'

export function createAdminNormsRouter(
  authContextService: AuthContextService,
  service: NormsService,
): Router {
  const router = Router()
  const controller = createNormsController(service)
  const read = createRequirePermission(authContextService, 'norms:read')
  const write = createRequirePermission(authContextService, 'norms:write')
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

export function createAdminNormCommentsRouter(
  authContextService: AuthContextService,
  service: NormsService,
): Router {
  const router = Router()
  const controller = createNormsController(service)
  const read = createRequirePermission(authContextService, 'norms:read')
  const write = createRequirePermission(authContextService, 'norms:write')

  router.get('/', read, controller.listComments)
  router.post('/', write, controller.createProject)
  router.patch('/:id', write, controller.moderate)

  return router
}

export function createPublicNormsRouter(service: NormsService): Router {
  const router = Router()
  const controller = createNormsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug/comments', controller.publicComments)
  router.get('/:slug', controller.getPublic)

  return router
}

export function createPublicNormCommentsRouter(service: NormsService): Router {
  const router = Router()
  const controller = createNormsController(service)

  router.get('/', controller.listPublicProjects)
  router.post('/', controller.createPublicComment)

  return router
}
