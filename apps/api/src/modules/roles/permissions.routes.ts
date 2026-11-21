import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createPermissionsController } from './permissions.controller.js'
import type { createRbacService } from './roles.service.js'

export function createPermissionsRouter(
  authContextService: AuthContextService,
  service: ReturnType<typeof createRbacService>,
): Router {
  const router = Router()
  const controller = createPermissionsController(service)
  const read = createRequirePermission(authContextService, 'permissions:read')
  const write = createRequirePermission(authContextService, 'permissions:write')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)

  return router
}
