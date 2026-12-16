import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createDatasetsController } from './datasets.controller.js'
import type { DatasetsService } from './datasets.service.js'

export function createAdminDatasetsRouter(
  authContextService: AuthContextService,
  service: DatasetsService,
): Router {
  const router = Router()
  const controller = createDatasetsController(service)
  const read = createRequirePermission(authContextService, 'datasets:read')
  const write = createRequirePermission(authContextService, 'datasets:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.post('/:id/resources', write, controller.addResource)
  router.patch('/:id/resources', write, controller.updateResource)
  router.patch('/:id/resources/:resourceId', write, controller.updateResource)
  router.delete('/:id/resources', write, controller.removeResource)
  router.delete('/:id/resources/:resourceId', write, controller.removeResource)

  return router
}

export function createPublicDatasetsRouter(service: DatasetsService): Router {
  const router = Router()
  const controller = createDatasetsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
