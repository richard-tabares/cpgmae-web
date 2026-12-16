import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createMenusController } from './menus.controller.js'
import type { MenusService } from './menus.service.js'

export function createAdminMenusRouter(
  authContextService: AuthContextService,
  service: MenusService,
): Router {
  const router = Router()
  const controller = createMenusController(service)
  const read = createRequirePermission(authContextService, 'menus:read')
  const write = createRequirePermission(authContextService, 'menus:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.post('/:id/items', write, controller.createItem)
  router.put('/:id/items/order', write, controller.reorderItems)
  router.patch('/:id/items/:itemId', write, controller.updateItem)
  router.delete('/:id/items/:itemId', write, controller.deleteItem)
  router.post('/:id/items/:itemId/restore', write, controller.restoreItem)

  return router
}

export function createPublicMenusRouter(service: MenusService): Router {
  const router = Router()
  const controller = createMenusController(service)

  router.get('/:location', controller.getPublic)

  return router
}
