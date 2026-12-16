import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createGalleriesController } from './galleries.controller.js'
import type { GalleriesService } from './galleries.service.js'

export function createAdminGalleriesRouter(
  authContextService: AuthContextService,
  service: GalleriesService,
): Router {
  const router = Router()
  const controller = createGalleriesController(service)
  const read = createRequirePermission(authContextService, 'galleries:read')
  const write = createRequirePermission(authContextService, 'galleries:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.post('/:id/items', write, controller.addItem)
  router.put('/:id/items/order', write, controller.reorderItems)
  router.patch('/:id/items/:itemId', write, controller.updateItem)
  router.delete('/:id/items', write, controller.deleteItem)
  router.delete('/:id/items/:itemId', write, controller.deleteItem)

  return router
}

export function createPublicGalleriesRouter(service: GalleriesService): Router {
  const router = Router()
  const controller = createGalleriesController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
