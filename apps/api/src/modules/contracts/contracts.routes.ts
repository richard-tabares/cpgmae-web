import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createContractsController } from './contracts.controller.js'
import type { ContractsService } from './contracts.service.js'

export function createAdminContractsRouter(
  authContextService: AuthContextService,
  service: ContractsService,
): Router {
  const router = Router()
  const controller = createContractsController(service)
  const read = createRequirePermission(authContextService, 'contracts:read')
  const write = createRequirePermission(authContextService, 'contracts:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.post('/:id/documents', write, controller.addDocument)
  router.delete('/:id/documents', write, controller.removeDocument)
  router.delete('/:id/documents/:documentId', write, controller.removeDocument)

  return router
}

export function createPublicContractsRouter(service: ContractsService): Router {
  const router = Router()
  const controller = createContractsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
