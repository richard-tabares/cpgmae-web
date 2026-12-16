import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createBudgetsController } from './budgets.controller.js'
import type { BudgetsService } from './budgets.service.js'

export function createAdminBudgetsRouter(
  authContextService: AuthContextService,
  service: BudgetsService,
): Router {
  const router = Router()
  const controller = createBudgetsController(service)
  const read = createRequirePermission(authContextService, 'budgets:read')
  const write = createRequirePermission(authContextService, 'budgets:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.post('/:id/items', write, controller.addItem)
  router.patch('/:id/items', write, controller.updateItem)
  router.patch('/:id/items/:itemId', write, controller.updateItem)
  router.delete('/:id/items', write, controller.removeItem)
  router.delete('/:id/items/:itemId', write, controller.removeItem)

  return router
}

export function createPublicBudgetsRouter(service: BudgetsService): Router {
  const router = Router()
  const controller = createBudgetsController(service)

  router.get('/', controller.listPublic)
  router.get('/:year', controller.getPublic)

  return router
}
