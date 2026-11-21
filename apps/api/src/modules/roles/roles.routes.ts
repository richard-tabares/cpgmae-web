import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createRolesController } from './roles.controller.js'
import type { createRbacService } from './roles.service.js'

export function createRolesRouter(
  authContextService: AuthContextService,
  service: ReturnType<typeof createRbacService>,
): Router {
  const router = Router()
  const controller = createRolesController(service)
  const read = createRequirePermission(authContextService, 'roles:read')
  const write = createRequirePermission(authContextService, 'roles:write')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.get('/:id/permissions', read, controller.listPermissions)
  router.put('/:id/permissions', write, controller.assignPermissions)

  return router
}
